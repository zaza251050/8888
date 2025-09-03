-- MySQL schema for health_app

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(191) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Example: insert an admin/test user (password: 123456)
-- INSERT INTO users (name, email, password)
-- VALUES ('Test User', 'test@example.com', '$2y$10$k1qkqg7i2o3s3l2R7z2HkO2kqjYxYj8v1Gm0J5g7uPp6fW9m7O6hW');

