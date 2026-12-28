import { spawn, execFile, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export interface TestServer {
  baseUrl: string
  stop: () => Promise<void>
}

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      const port = typeof address === 'object' && address ? address.port : 0
      probe.close(() => resolve(port))
    })
  })
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function killProcess(child: ChildProcess) {
  if (child.exitCode !== null || child.killed) return
  if (process.platform === 'win32' && child.pid) {
    await new Promise<void>((resolve) => {
      execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], () => resolve())
    })
    await Promise.race([once(child, 'exit'), delay(5_000)])
    return
  }
  child.kill('SIGTERM')
  await Promise.race([once(child, 'exit'), delay(5_000)])
  if (child.exitCode === null) child.kill('SIGKILL')
}

async function removeDatabaseFiles(databasePath: string) {
  // บน Windows ไฟล์อาจถูกปล่อยหลัง process จบช้าเล็กน้อย จึงลองลบซ้ำแบบไม่ทำให้เทสต์ล้ม
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      for (const suffix of ['', '-wal', '-shm']) {
        rmSync(`${databasePath}${suffix}`, { force: true })
      }
      return
    } catch {
      await delay(250)
    }
  }
}

/**
 * เปิด Nuxt dev server บนพอร์ตว่างพร้อมฐานข้อมูล SQLite ชั่วคราวและ seed ข้อมูลตัวอย่าง
 * เพื่อทดสอบ API จริงผ่าน HTTP โดยไม่กระทบฐานข้อมูลของโปรเจกต์
 */
export async function startTestServer(): Promise<TestServer> {
  const port = await getFreePort()
  const baseUrl = `http://127.0.0.1:${port}`
  const dir = join(tmpdir(), 'pfoboard-api-tests')
  mkdirSync(dir, { recursive: true })
  const databasePath = join(dir, `api-${Date.now()}-${process.pid}.db`)

  const logs: string[] = []
  let exited = false
  let exitInfo = ''

  const child = spawn(
    process.execPath,
    ['node_modules/nuxt/bin/nuxt.mjs', 'dev', '--host', '127.0.0.1', '--port', String(port)],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NUXT_DATABASE_PATH: databasePath,
        NUXT_SEED_DEMO: 'true',
        NUXT_EXPOSE_RESET_LINK: 'true',
        NUXT_EXPOSE_VERIFY_LINK: 'true',
        NUXT_TELEMETRY_DISABLED: '1',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )

  const capture = (chunk: Buffer) => {
    logs.push(chunk.toString())
    if (logs.length > 120) logs.shift()
  }
  child.stdout?.on('data', capture)
  child.stderr?.on('data', capture)
  child.once('exit', (code, signal) => {
    exited = true
    exitInfo = `code=${code} signal=${signal}`
  })

  const deadline = Date.now() + 120_000
  let ready = false
  while (Date.now() < deadline) {
    if (exited) break
    try {
      const response = await fetch(`${baseUrl}/api/auth/session`)
      if (response.ok) {
        ready = true
        break
      }
    } catch {
      // server ยังไม่พร้อม ให้ลองใหม่
    }
    await delay(500)
  }

  if (!ready) {
    await killProcess(child)
    throw new Error(
      `Test server did not become ready (${exitInfo || 'timeout'}).\n${logs.join('').slice(-4_000)}`,
    )
  }

  return {
    baseUrl,
    stop: async () => {
      await killProcess(child)
      await removeDatabaseFiles(databasePath)
    },
  }
}
