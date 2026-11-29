CREATE TABLE IF NOT EXISTS admins (
  id VARCHAR(36) PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at VARCHAR(40) NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  organizer_name VARCHAR(255) NOT NULL,
  organizer_logo_url VARCHAR(500),
  cover_image_url VARCHAR(500),
  frame_template_url VARCHAR(500),
  start_date VARCHAR(40) NOT NULL,
  end_date VARCHAR(40) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ongoing',
  winner_candidate_id VARCHAR(36),
  app_share_percent INT NOT NULL DEFAULT 30,
  organizer_share_percent INT NOT NULL DEFAULT 70,
  created_at VARCHAR(40) NOT NULL
);

CREATE TABLE IF NOT EXISTS candidates (
  id VARCHAR(36) PRIMARY KEY,
  event_id VARCHAR(36) NOT NULL,
  candidate_number INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  bio TEXT,
  photo_url VARCHAR(500),
  total_votes INT NOT NULL DEFAULT 0,
  total_gift_value INT NOT NULL DEFAULT 0,
  is_winner TINYINT(1) NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_candidates_event (event_id)
);

CREATE TABLE IF NOT EXISTS gift_tiers (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(50) NOT NULL,
  price INT NOT NULL,
  vote_equivalent INT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS transactions (
  id VARCHAR(36) PRIMARY KEY,
  order_id VARCHAR(64) NOT NULL UNIQUE,
  event_id VARCHAR(36) NOT NULL,
  candidate_id VARCHAR(36) NOT NULL,
  gift_tier_id VARCHAR(36),
  voter_name VARCHAR(120) NOT NULL,
  type VARCHAR(20) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  vote_points INT NOT NULL DEFAULT 0,
  amount INT NOT NULL,
  app_revenue INT NOT NULL DEFAULT 0,
  organizer_revenue INT NOT NULL DEFAULT 0,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  payment_method VARCHAR(50),
  message TEXT,
  created_at VARCHAR(40) NOT NULL,
  paid_at VARCHAR(40),
  INDEX idx_transactions_event (event_id),
  INDEX idx_transactions_status (payment_status)
);

CREATE TABLE IF NOT EXISTS comments (
  id VARCHAR(36) PRIMARY KEY,
  candidate_id VARCHAR(36) NOT NULL,
  transaction_id VARCHAR(36),
  sender_name VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_comments_candidate (candidate_id)
);

CREATE TABLE IF NOT EXISTS banners_and_quotes (
  id VARCHAR(36) PRIMARY KEY,
  type VARCHAR(30) NOT NULL,
  content_text TEXT NOT NULL,
  image_url VARCHAR(500),
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0
);
