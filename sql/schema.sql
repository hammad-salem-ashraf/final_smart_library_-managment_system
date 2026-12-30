CREATE DATABASE IF NOT EXISTS smart_library CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_library;

CREATE TABLE IF NOT EXISTS roles (
 id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50) NOT NULL UNIQUE, description VARCHAR(255)
);
CREATE TABLE IF NOT EXISTS permissions (
 id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE, description VARCHAR(255)
);
CREATE TABLE IF NOT EXISTS role_permissions (
 role_id INT NOT NULL, permission_id INT NOT NULL, PRIMARY KEY(role_id, permission_id),
 FOREIGN KEY(role_id) REFERENCES roles(id) ON DELETE CASCADE, FOREIGN KEY(permission_id) REFERENCES permissions(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS users (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, identifier VARCHAR(50) NOT NULL UNIQUE, name VARCHAR(150) NOT NULL,
 email VARCHAR(150) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL, role_id INT NOT NULL,
 status ENUM('active','inactive','suspended','archived') DEFAULT 'active', phone VARCHAR(30), department VARCHAR(100),
 profile_image VARCHAR(255), expires_at DATETIME NULL, last_login DATETIME NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(role_id) REFERENCES roles(id)
);
CREATE TABLE IF NOT EXISTS user_sessions (id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT NOT NULL,session_id VARCHAR(255) UNIQUE,ip_address VARCHAR(45),user_agent VARCHAR(255),created_at DATETIME DEFAULT CURRENT_TIMESTAMP,expires_at DATETIME,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS login_history (id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT,success BOOLEAN DEFAULT FALSE,ip_address VARCHAR(45),user_agent VARCHAR(255),created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL);

CREATE TABLE IF NOT EXISTS categories (id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(100) NOT NULL UNIQUE,parent_id INT NULL,FOREIGN KEY(parent_id) REFERENCES categories(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS authors (id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(150) NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS publishers (id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(150) NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS subjects (id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(150) NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS books (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,isbn VARCHAR(30) NULL,unique_isbn VARCHAR(30) GENERATED ALWAYS AS (IF(isbn IS NULL,NULL,isbn)) STORED,
 title VARCHAR(255) NOT NULL,subtitle VARCHAR(255),edition VARCHAR(50),publication_year INT,pages INT,language VARCHAR(50),
 description TEXT,category_id INT,publisher_id INT,subject_id INT,classification_number VARCHAR(50),acquisition_source VARCHAR(150),
 acquisition_cost DECIMAL(12,2),purchase_date DATE,status ENUM('active','archived') DEFAULT 'active',cover_image VARCHAR(255),
 created_by BIGINT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uq_books_isbn (unique_isbn),FOREIGN KEY(category_id) REFERENCES categories(id),FOREIGN KEY(publisher_id) REFERENCES publishers(id),FOREIGN KEY(subject_id) REFERENCES subjects(id),FOREIGN KEY(created_by) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS book_authors(book_id BIGINT NOT NULL,author_id INT NOT NULL,PRIMARY KEY(book_id,author_id),FOREIGN KEY(book_id) REFERENCES books(id) ON DELETE CASCADE,FOREIGN KEY(author_id) REFERENCES authors(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS book_copies (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,book_id BIGINT NOT NULL,copy_code VARCHAR(50) NOT NULL UNIQUE,status ENUM('available','borrowed','reserved','damaged','lost','withdrawn','repair') DEFAULT 'available',
 condition_status ENUM('excellent','good','fair','poor') DEFAULT 'good',location VARCHAR(100),shelf VARCHAR(50),qr_code VARCHAR(255),created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(book_id) REFERENCES books(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS inventory_adjustments(id BIGINT AUTO_INCREMENT PRIMARY KEY,copy_id BIGINT NOT NULL,action VARCHAR(50),reason TEXT,recorded_by BIGINT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(copy_id) REFERENCES book_copies(id),FOREIGN KEY(recorded_by) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS borrowings(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT NOT NULL,librarian_id BIGINT NOT NULL,transaction_number VARCHAR(50) NOT NULL UNIQUE,borrowed_at DATETIME DEFAULT CURRENT_TIMESTAMP,due_at DATETIME NOT NULL,status ENUM('open','returned','cancelled','overdue') DEFAULT 'open',FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(librarian_id) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS borrowing_items(id BIGINT AUTO_INCREMENT PRIMARY KEY,borrowing_id BIGINT NOT NULL,copy_id BIGINT NOT NULL,due_at DATETIME NOT NULL,returned_at DATETIME NULL,status ENUM('borrowed','returned','lost','damaged') DEFAULT 'borrowed',FOREIGN KEY(borrowing_id) REFERENCES borrowings(id),FOREIGN KEY(copy_id) REFERENCES book_copies(id),UNIQUE KEY uq_borrow_copy (copy_id, returned_at));
CREATE TABLE IF NOT EXISTS renewals(id BIGINT AUTO_INCREMENT PRIMARY KEY,borrowing_item_id BIGINT NOT NULL,previous_due_at DATETIME NOT NULL,new_due_at DATETIME NOT NULL,renewed_by BIGINT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(borrowing_item_id) REFERENCES borrowing_items(id),FOREIGN KEY(renewed_by) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS reservations(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT NOT NULL,book_id BIGINT NOT NULL,queue_position INT NOT NULL DEFAULT 1,status ENUM('pending','available','fulfilled','cancelled','expired','rejected') DEFAULT 'pending',reserved_at DATETIME DEFAULT CURRENT_TIMESTAMP,expires_at DATETIME NULL,copy_id BIGINT NULL,FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(book_id) REFERENCES books(id),FOREIGN KEY(copy_id) REFERENCES book_copies(id));

CREATE TABLE IF NOT EXISTS fines(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT NOT NULL,borrowing_item_id BIGINT NULL,type ENUM('overdue','damage','lost','other') DEFAULT 'overdue',amount DECIMAL(12,2) NOT NULL,status ENUM('unpaid','partial','paid','waived') DEFAULT 'unpaid',reason TEXT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(borrowing_item_id) REFERENCES borrowing_items(id));
CREATE TABLE IF NOT EXISTS payment_methods(id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(50) NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS payments(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT NOT NULL,fine_id BIGINT NULL,amount DECIMAL(12,2) NOT NULL,payment_method_id INT,reference VARCHAR(100),status ENUM('pending','verified','rejected') DEFAULT 'pending',received_by BIGINT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,verified_at DATETIME NULL,FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(fine_id) REFERENCES fines(id),FOREIGN KEY(payment_method_id) REFERENCES payment_methods(id),FOREIGN KEY(received_by) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS fine_waivers(id BIGINT AUTO_INCREMENT PRIMARY KEY,fine_id BIGINT NOT NULL,amount DECIMAL(12,2) NOT NULL,reason TEXT NOT NULL,authorized_by BIGINT NOT NULL,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(fine_id) REFERENCES fines(id),FOREIGN KEY(authorized_by) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS acquisition_requests(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT NOT NULL,title VARCHAR(255) NOT NULL,author VARCHAR(150),isbn VARCHAR(30),reason TEXT,status ENUM('pending','approved','rejected','cancelled','purchased') DEFAULT 'pending',created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS suppliers(id BIGINT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(150) NOT NULL UNIQUE,email VARCHAR(150),phone VARCHAR(30),address TEXT,status ENUM('active','inactive') DEFAULT 'active');
CREATE TABLE IF NOT EXISTS purchase_orders(id BIGINT AUTO_INCREMENT PRIMARY KEY,supplier_id BIGINT,order_number VARCHAR(50) NOT NULL UNIQUE,status ENUM('draft','submitted','approved','ordered','delivered','cancelled') DEFAULT 'draft',total DECIMAL(12,2) DEFAULT 0,created_by BIGINT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(supplier_id) REFERENCES suppliers(id),FOREIGN KEY(created_by) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS digital_resources(id BIGINT AUTO_INCREMENT PRIMARY KEY,title VARCHAR(255) NOT NULL,resource_type ENUM('ebook','pdf','journal','research','lecture','publication') DEFAULT 'pdf',category VARCHAR(100),file_path VARCHAR(255) NOT NULL,access_level ENUM('public','students','staff','restricted') DEFAULT 'public',uploaded_by BIGINT,status ENUM('active','archived') DEFAULT 'active',created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(uploaded_by) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS resource_access_logs(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT,resource_id BIGINT NOT NULL,action ENUM('view','download') NOT NULL,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(resource_id) REFERENCES digital_resources(id));

CREATE TABLE IF NOT EXISTS notifications(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT,title VARCHAR(150) NOT NULL,message TEXT NOT NULL,type VARCHAR(50),is_read BOOLEAN DEFAULT FALSE,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS announcements(id BIGINT AUTO_INCREMENT PRIMARY KEY,title VARCHAR(150) NOT NULL,content TEXT NOT NULL,created_by BIGINT,starts_at DATETIME DEFAULT CURRENT_TIMESTAMP,expires_at DATETIME NULL,FOREIGN KEY(created_by) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS feedback(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT,type ENUM('feedback','complaint','support') DEFAULT 'feedback',subject VARCHAR(150),message TEXT NOT NULL,status ENUM('open','in_progress','resolved','closed') DEFAULT 'open',created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS library_assets(id BIGINT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(150) NOT NULL,asset_code VARCHAR(50) NOT NULL UNIQUE,type VARCHAR(100),location VARCHAR(100),condition_status ENUM('excellent','good','fair','poor') DEFAULT 'good',status ENUM('active','maintenance','damaged','retired') DEFAULT 'active',created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reading_rooms(id BIGINT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(100) NOT NULL UNIQUE,capacity INT DEFAULT 0,status ENUM('open','closed','maintenance') DEFAULT 'open');
CREATE TABLE IF NOT EXISTS study_seats(id BIGINT AUTO_INCREMENT PRIMARY KEY,room_id BIGINT NOT NULL,seat_code VARCHAR(50) NOT NULL UNIQUE,status ENUM('available','reserved','maintenance') DEFAULT 'available',FOREIGN KEY(room_id) REFERENCES reading_rooms(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS room_reservations(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT NOT NULL,seat_id BIGINT NOT NULL,start_at DATETIME NOT NULL,end_at DATETIME NOT NULL,status ENUM('reserved','checked_in','completed','cancelled','no_show') DEFAULT 'reserved',FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(seat_id) REFERENCES study_seats(id));
CREATE TABLE IF NOT EXISTS visitor_logs(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT NULL,visitor_name VARCHAR(150),visitor_type ENUM('student','staff','visitor') DEFAULT 'visitor',check_in DATETIME DEFAULT CURRENT_TIMESTAMP,check_out DATETIME NULL,method ENUM('manual','qr') DEFAULT 'manual',FOREIGN KEY(user_id) REFERENCES users(id));

CREATE TABLE IF NOT EXISTS audit_logs(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id BIGINT,action VARCHAR(100) NOT NULL,entity VARCHAR(100),entity_id VARCHAR(100),details TEXT,ip_address VARCHAR(45),created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS system_settings(`key` VARCHAR(100) PRIMARY KEY,`value` TEXT,updated_by BIGINT,updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,FOREIGN KEY(updated_by) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS backup_logs(id BIGINT AUTO_INCREMENT PRIMARY KEY,file_name VARCHAR(255),status ENUM('success','failed') DEFAULT 'success',created_by BIGINT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(created_by) REFERENCES users(id));

INSERT IGNORE INTO roles(id,name,description) VALUES
 (1,'admin','System administrator'),(2,'librarian','Library operations staff'),(3,'student','Registered student'),(4,'staff','Lecturer or institutional staff');
INSERT IGNORE INTO payment_methods(id,name) VALUES (1,'Cash'),(2,'Bank Transfer'),(3,'Card'),(4,'Mobile Money');
INSERT IGNORE INTO system_settings(`key`,`value`) VALUES
 ('library_name','Smart Institutional Library'),('borrowing_days','14'),('max_borrowings','5'),('max_renewals','2'),('daily_fine_rate','1.00'),('opening_hour','08:00'),('closing_hour','18:00');
