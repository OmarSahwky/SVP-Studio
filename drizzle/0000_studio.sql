CREATE TABLE plans(id TEXT PRIMARY KEY,price INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE media(id TEXT PRIMARY KEY,mime TEXT,title TEXT,category INTEGER,visible INTEGER DEFAULT 1,removed INTEGER DEFAULT 0,size INTEGER DEFAULT 0);
--> statement-breakpoint
CREATE TABLE customers(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,email TEXT UNIQUE,phone TEXT,company TEXT,hash TEXT,salt TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP,studio TEXT DEFAULT 'queued',client TEXT DEFAULT 'queued');
--> statement-breakpoint
CREATE TABLE sessions(id TEXT PRIMARY KEY,customer INTEGER,csrf TEXT,expires INTEGER);
--> statement-breakpoint
CREATE TABLE requests(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,email TEXT,message TEXT,plan TEXT,price INTEGER,status TEXT DEFAULT 'new',created TEXT DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE limits(id TEXT PRIMARY KEY,hits INTEGER,expires INTEGER);
--> statement-breakpoint
CREATE TABLE audit(id INTEGER PRIMARY KEY,event TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
