import { sql } from 'drizzle-orm'
import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    username: text('username').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: ['creator', 'client', 'admin'] })
      .notNull()
      .default('creator'),
    displayName: text('display_name').notNull(),
    avatarUrl: text('avatar_url'),
    bio: text('bio'),
    emailVerifiedAt: integer('email_verified_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    uniqueIndex('users_username_unique').on(table.username),
    uniqueIndex('users_email_unique').on(table.email),
    index('users_role_idx').on(table.role),
  ],
)

export const sessions = sqliteTable(
  'sessions',
  {
    // SHA-256 hash of the opaque cookie token (never the token itself)
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    userAgent: text('user_agent'),
    ip: text('ip'),
  },
  (table) => [
    index('sessions_user_id_idx').on(table.userId),
    index('sessions_expires_at_idx').on(table.expiresAt),
  ],
)

export const passwordResetTokens = sqliteTable(
  'password_reset_tokens',
  {
    // SHA-256 hash of the one-time reset token (never the token itself)
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index('password_reset_tokens_user_id_idx').on(table.userId),
    index('password_reset_tokens_expires_at_idx').on(table.expiresAt),
  ],
)

export const emailVerificationTokens = sqliteTable(
  'email_verification_tokens',
  {
    // SHA-256 hash of the one-time verification token (never the token itself)
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index('email_verification_tokens_user_id_idx').on(table.userId),
    index('email_verification_tokens_expires_at_idx').on(table.expiresAt),
  ],
)

export type UserRow = typeof users.$inferSelect
export type NewUserRow = typeof users.$inferInsert
export type SessionRow = typeof sessions.$inferSelect
export type PasswordResetTokenRow = typeof passwordResetTokens.$inferSelect
export type EmailVerificationTokenRow = typeof emailVerificationTokens.$inferSelect

export const creatorProfiles = sqliteTable('creator_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  specialties: text('specialties').notNull(),
  rating: real('rating').notNull().default(0),
  completedJobs: integer('completed_jobs').notNull().default(0),
  responseTime: text('response_time').notNull().default('ตอบกลับใน 1 ชม.'),
  startingPrice: integer('starting_price').notNull().default(0),
  available: integer('available', { mode: 'boolean' }).notNull().default(true),
  coverImage: text('cover_image'),
})

export const portfolios = sqliteTable(
  'portfolios',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    category: text('category').notNull(),
    tags: text('tags').notNull(),
    description: text('description').notNull(),
    coverImage: text('cover_image').notNull(),
    // JSON arrays stored as text (images, tools, processSteps)
    images: text('images').notNull().default('[]'),
    tools: text('tools').notNull().default('[]'),
    processSteps: text('process_steps').notNull().default('[]'),
    startingPrice: integer('starting_price').notNull().default(0),
    likes: integer('likes').notNull().default(0),
    views: integer('views').notNull().default(0),
    status: text('status', { enum: ['available', 'full'] })
      .notNull()
      .default('available'),
    publishedAt: integer('published_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index('portfolios_creator_id_idx').on(table.creatorId),
    index('portfolios_category_idx').on(table.category),
    index('portfolios_status_idx').on(table.status),
    index('portfolios_published_at_idx').on(table.publishedAt),
  ],
)

export type CreatorProfileRow = typeof creatorProfiles.$inferSelect
export type NewCreatorProfileRow = typeof creatorProfiles.$inferInsert
export type PortfolioRow = typeof portfolios.$inferSelect
export type NewPortfolioRow = typeof portfolios.$inferInsert

export const services = sqliteTable(
  'services',
  {
    id: text('id').primaryKey(),
    creatorId: text('creator_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    portfolioId: text('portfolio_id').references(() => portfolios.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    category: text('category').notNull(),
    description: text('description').notNull(),
    coverImage: text('cover_image').notNull(),
    images: text('images').notNull().default('[]'),
    rating: real('rating').notNull().default(0),
    reviewCount: integer('review_count').notNull().default(0),
    status: text('status', { enum: ['available', 'full'] })
      .notNull()
      .default('available'),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index('services_creator_id_idx').on(table.creatorId),
    index('services_portfolio_id_idx').on(table.portfolioId),
    index('services_category_idx').on(table.category),
  ],
)

export const servicePackages = sqliteTable(
  'service_packages',
  {
    id: text('id').primaryKey(),
    serviceId: text('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    price: integer('price').notNull().default(0),
    description: text('description').notNull(),
    deliverables: text('deliverables').notNull().default('[]'),
    revisions: integer('revisions').notNull().default(1),
    deliveryDays: integer('delivery_days').notNull().default(7),
    recommended: integer('recommended', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('service_packages_service_id_idx').on(table.serviceId)],
)

export const serviceReviews = sqliteTable(
  'service_reviews',
  {
    id: text('id').primaryKey(),
    serviceId: text('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
    author: text('author').notNull(),
    project: text('project').notNull(),
    rating: real('rating').notNull().default(5),
    text: text('text').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [index('service_reviews_service_id_idx').on(table.serviceId)],
)

export type ServiceRow = typeof services.$inferSelect
export type NewServiceRow = typeof services.$inferInsert
export type ServicePackageRow = typeof servicePackages.$inferSelect
export type NewServicePackageRow = typeof servicePackages.$inferInsert
export type ServiceReviewRow = typeof serviceReviews.$inferSelect
export type NewServiceReviewRow = typeof serviceReviews.$inferInsert

export const jobRequests = sqliteTable(
  'job_requests',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull(),
    creatorId: text('creator_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    clientId: text('client_id').references(() => users.id, { onDelete: 'set null' }),
    serviceId: text('service_id').references(() => services.id, { onDelete: 'set null' }),
    packageId: text('package_id').references(() => servicePackages.id, { onDelete: 'set null' }),
    clientName: text('client_name').notNull(),
    clientProject: text('client_project').notNull(),
    title: text('title').notNull(),
    brief: text('brief').notNull().default(''),
    usageNote: text('usage_note').notNull().default(''),
    budget: integer('budget').notNull().default(0),
    durationDays: integer('duration_days').notNull().default(7),
    status: text('status', {
      enum: ['new', 'accepted', 'declined', 'in_progress', 'completed'],
    })
      .notNull()
      .default('new'),
    stage: integer('stage').notNull().default(0),
    totalStages: integer('total_stages').notNull().default(3),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index('job_requests_creator_id_idx').on(table.creatorId),
    index('job_requests_status_idx').on(table.status),
  ],
)

export type JobRequestRow = typeof jobRequests.$inferSelect
export type NewJobRequestRow = typeof jobRequests.$inferInsert

export const userSettings = sqliteTable('user_settings', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  notifyMessages: integer('notify_messages', { mode: 'boolean' }).notNull().default(true),
  notifyUpdates: integer('notify_updates', { mode: 'boolean' }).notNull().default(true),
  notifyNews: integer('notify_news', { mode: 'boolean' }).notNull().default(false),
})

export type UserSettingsRow = typeof userSettings.$inferSelect

export const payoutAccounts = sqliteTable('payout_accounts', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  bankName: text('bank_name').notNull(),
  accountNumber: text('account_number').notNull(),
  accountName: text('account_name').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
})

export type PayoutAccountRow = typeof payoutAccounts.$inferSelect

export const notifications = sqliteTable(
  'notifications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull().default('system'),
    title: text('title').notNull(),
    body: text('body').notNull().default(''),
    link: text('link').notNull().default(''),
    isRead: integer('is_read', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index('notifications_user_id_idx').on(table.userId),
    index('notifications_is_read_idx').on(table.isRead),
  ],
)

export type NotificationRow = typeof notifications.$inferSelect

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    orderId: text('order_id').references(() => jobRequests.id, { onDelete: 'set null' }),
    orderCode: text('order_code').notNull().default(''),
    label: text('label').notNull(),
    amount: integer('amount').notNull().default(0),
    status: text('status', { enum: ['pending', 'success', 'refunded'] })
      .notNull()
      .default('success'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [index('transactions_user_id_idx').on(table.userId)],
)

export type TransactionRow = typeof transactions.$inferSelect

export const collections = sqliteTable(
  'collections',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [index('collections_user_id_idx').on(table.userId)],
)

export type CollectionRow = typeof collections.$inferSelect

export const collectionItems = sqliteTable(
  'collection_items',
  {
    id: text('id').primaryKey(),
    collectionId: text('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    portfolioId: text('portfolio_id')
      .notNull()
      .references(() => portfolios.id, { onDelete: 'cascade' }),
    addedAt: integer('added_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index('collection_items_collection_id_idx').on(table.collectionId),
    index('collection_items_portfolio_id_idx').on(table.portfolioId),
    uniqueIndex('collection_items_unique_idx').on(table.collectionId, table.portfolioId),
  ],
)

export type CollectionItemRow = typeof collectionItems.$inferSelect

export const orderReviews = sqliteTable(
  'order_reviews',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .unique()
      .references(() => jobRequests.id, { onDelete: 'cascade' }),
    creatorId: text('creator_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    clientId: text('client_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rating: real('rating').notNull().default(5),
    quality: integer('quality').notNull().default(5),
    communication: integer('communication').notNull().default(5),
    punctuality: integer('punctuality').notNull().default(5),
    tags: text('tags').notNull().default('[]'),
    comment: text('comment').notNull().default(''),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [index('order_reviews_creator_id_idx').on(table.creatorId)],
)

export type OrderReviewRow = typeof orderReviews.$inferSelect

export const orderStageFiles = sqliteTable(
  'order_stage_files',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => jobRequests.id, { onDelete: 'cascade' }),
    stage: integer('stage').notNull(),
    fileName: text('file_name').notNull(),
    mimeType: text('mime_type').notNull().default('application/octet-stream'),
    sizeBytes: integer('size_bytes').notNull().default(0),
    dataUrl: text('data_url').notNull(),
    uploadedBy: text('uploaded_by')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [index('order_stage_files_order_id_idx').on(table.orderId)],
)

export type OrderStageFileRow = typeof orderStageFiles.$inferSelect

export const orderStageComments = sqliteTable(
  'order_stage_comments',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => jobRequests.id, { onDelete: 'cascade' }),
    stage: integer('stage').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [index('order_stage_comments_order_id_idx').on(table.orderId)],
)

export type OrderStageCommentRow = typeof orderStageComments.$inferSelect

export const messages = sqliteTable(
  'messages',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => jobRequests.id, { onDelete: 'cascade' }),
    senderId: text('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull().default(''),
    fileName: text('file_name').notNull().default(''),
    mimeType: text('mime_type').notNull().default(''),
    sizeBytes: integer('size_bytes').notNull().default(0),
    dataUrl: text('data_url').notNull().default(''),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index('messages_order_id_idx').on(table.orderId),
    index('messages_created_at_idx').on(table.createdAt),
  ],
)

export type MessageRow = typeof messages.$inferSelect

export const conversationReads = sqliteTable(
  'conversation_reads',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => jobRequests.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    lastReadAt: integer('last_read_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    uniqueIndex('conversation_reads_unique_idx').on(table.orderId, table.userId),
  ],
)

export type ConversationReadRow = typeof conversationReads.$inferSelect

export const escrowPayments = sqliteTable(
  'escrow_payments',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull(),
    orderId: text('order_id')
      .notNull()
      .references(() => jobRequests.id, { onDelete: 'cascade' }),
    stage: integer('stage').notNull(),
    amount: integer('amount').notNull(),
    fee: integer('fee').notNull().default(0),
    total: integer('total').notNull(),
    method: text('method').notNull().default('promptpay'),
    status: text('status', { enum: ['pending', 'held', 'released', 'refunded'] })
      .notNull()
      .default('pending'),
    paidAt: integer('paid_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    uniqueIndex('escrow_payments_code_unique').on(table.code),
    uniqueIndex('escrow_payments_order_stage_unique').on(table.orderId, table.stage),
  ],
)

export type EscrowPaymentRow = typeof escrowPayments.$inferSelect

export const reports = sqliteTable(
  'reports',
  {
    id: text('id').primaryKey(),
    reporterId: text('reporter_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    targetType: text('target_type', {
      enum: ['user', 'portfolio', 'service', 'message'],
    }).notNull(),
    targetRef: text('target_ref').notNull().default(''),
    reason: text('reason').notNull(),
    detail: text('detail').notNull().default(''),
    status: text('status', {
      enum: ['pending', 'reviewing', 'resolved', 'dismissed'],
    })
      .notNull()
      .default('pending'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    index('reports_reporter_id_idx').on(table.reporterId),
    index('reports_status_idx').on(table.status),
  ],
)

export type ReportRow = typeof reports.$inferSelect

export const userBlocks = sqliteTable(
  'user_blocks',
  {
    id: text('id').primaryKey(),
    blockerId: text('blocker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    blockedUserId: text('blocked_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    uniqueIndex('user_blocks_unique_idx').on(table.blockerId, table.blockedUserId),
    index('user_blocks_blocker_id_idx').on(table.blockerId),
  ],
)

export type UserBlockRow = typeof userBlocks.$inferSelect

export const follows = sqliteTable(
  'follows',
  {
    id: text('id').primaryKey(),
    followerId: text('follower_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    followingId: text('following_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    uniqueIndex('follows_pair_unique').on(table.followerId, table.followingId),
    index('follows_following_id_idx').on(table.followingId),
  ],
)

export type FollowRow = typeof follows.$inferSelect

export const uploads = sqliteTable(
  'uploads',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    fileName: text('file_name').notNull().default(''),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    data: text('data').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [index('uploads_owner_id_idx').on(table.ownerId)],
)

export type UploadRow = typeof uploads.$inferSelect

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
})

export type CategoryRow = typeof categories.$inferSelect

export const tags = sqliteTable(
  'tags',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [uniqueIndex('tags_name_unique').on(table.name)],
)

export type TagRow = typeof tags.$inferSelect

export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: text('id').primaryKey(),
    adminId: text('admin_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    adminName: text('admin_name').notNull().default(''),
    action: text('action').notNull(),
    detail: text('detail').notNull().default(''),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [index('audit_logs_created_at_idx').on(table.createdAt)],
)

export type AuditLogRow = typeof auditLogs.$inferSelect

export const siteBanners = sqliteTable('site_banners', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  imageUrl: text('image_url').notNull(),
  linkUrl: text('link_url').notNull().default(''),
  status: text('status', { enum: ['draft', 'published'] })
    .notNull()
    .default('draft'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
})

export type SiteBannerRow = typeof siteBanners.$inferSelect

export const featuredItems = sqliteTable('featured_items', {
  id: text('id').primaryKey(),
  type: text('type', { enum: ['creator', 'portfolio'] }).notNull(),
  refId: text('ref_id').notNull(),
  label: text('label').notNull().default(''),
  pinned: integer('pinned', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
})

export type FeaturedItemRow = typeof featuredItems.$inferSelect
