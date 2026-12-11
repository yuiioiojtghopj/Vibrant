-- MySQL 8 / utf8mb4; select the intended application database before running.

CREATE TABLE IF NOT EXISTS settings(name VARCHAR(64) PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id VARCHAR(64) PRIMARY KEY,email VARCHAR(254) UNIQUE NOT NULL,created DOUBLE NOT NULL,state LONGTEXT NULL,version INT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS challenges(id VARCHAR(64) PRIMARY KEY,email VARCHAR(254) NOT NULL,ip VARCHAR(64) NOT NULL,digest CHAR(64) NOT NULL,created DOUBLE NOT NULL,expires DOUBLE NOT NULL,attempts INT NOT NULL DEFAULT 0,status VARCHAR(20) NOT NULL,INDEX challenges_email_time(email,created),INDEX challenges_ip_time(ip,created));
CREATE TABLE IF NOT EXISTS sessions(digest CHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,expires DOUBLE NOT NULL,INDEX sessions_user(user_id));
CREATE TABLE IF NOT EXISTS verify_events(id BIGINT AUTO_INCREMENT PRIMARY KEY,ip VARCHAR(64) NOT NULL,created DOUBLE NOT NULL,INDEX verify_ip_time(ip,created));

CREATE TABLE IF NOT EXISTS fitness_profiles(user_id VARCHAR(64) PRIMARY KEY,data LONGTEXT NOT NULL,revision INT NOT NULL DEFAULT 1,hold_reason TEXT NULL,updated DOUBLE NOT NULL);
CREATE TABLE IF NOT EXISTS profile_history(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id VARCHAR(64) NOT NULL,data LONGTEXT NOT NULL,created DOUBLE NOT NULL,INDEX profile_user_time(user_id,created));
CREATE TABLE IF NOT EXISTS fitness_plans(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,version INT NOT NULL,profile_revision INT NOT NULL,status VARCHAR(24) NOT NULL,data LONGTEXT NOT NULL,created DOUBLE NOT NULL,source_session VARCHAR(64) NULL,UNIQUE KEY plan_session(source_session),INDEX plan_user_time(user_id,created));
CREATE TABLE IF NOT EXISTS training_sessions(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,plan_id VARCHAR(64) NOT NULL,status VARCHAR(24) NOT NULL,snapshot LONGTEXT NOT NULL,progress LONGTEXT NOT NULL,feedback LONGTEXT NULL,started DOUBLE NOT NULL,finished DOUBLE NULL,INDEX training_user_time(user_id,started));
CREATE TABLE IF NOT EXISTS plan_updates(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,session_id VARCHAR(64) NOT NULL UNIQUE,status VARCHAR(24) NOT NULL,error TEXT NULL,plan_id VARCHAR(64) NULL,created DOUBLE NOT NULL,updated DOUBLE NOT NULL);
CREATE TABLE IF NOT EXISTS fitness_tests(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,kind VARCHAR(32) NOT NULL,value DOUBLE NOT NULL,unit VARCHAR(20) NOT NULL,test_date DATE NOT NULL,source VARCHAR(32) NOT NULL,created DOUBLE NOT NULL,UNIQUE KEY test_user_day(user_id,kind,test_date));
CREATE TABLE IF NOT EXISTS meal_logs(id VARCHAR(64) PRIMARY KEY,user_id VARCHAR(64) NOT NULL,log_date DATE NOT NULL,slot VARCHAR(20) NOT NULL,status VARCHAR(20) NOT NULL,note VARCHAR(400) NOT NULL,created DOUBLE NOT NULL,UNIQUE KEY meal_user_slot(user_id,log_date,slot));
CREATE TABLE IF NOT EXISTS coach_messages(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id VARCHAR(64) NOT NULL,role VARCHAR(16) NOT NULL,content TEXT NOT NULL,created DOUBLE NOT NULL,INDEX message_user_time(user_id,created));
CREATE TABLE IF NOT EXISTS user_preferences(user_id VARCHAR(64) PRIMARY KEY,data TEXT NOT NULL);
