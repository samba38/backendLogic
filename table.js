const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const faker = require('faker')
const initalizeSqlDB = async () => {
  const db = open({
    filename: 'data.db',
    driver: sqlite3.Database,
  })
  return db
}

const tableCreate = async () => {
  const db = await initalizeSqlDB()
  const tableQuery = `
    CREATE TABLE IF NOT EXISTS Customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      phone TEXT
    );
  `
  await db.run(tableQuery)
  console.log('Table Created')
}

const tableCreateProducts = async () => {
  const db = await initalizeSqlDB()
  const tableQuery = `
    CREATE TABLE IF NOT EXISTS Products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER DEFAULT 0
    );
  `
  await db.run(tableQuery)
  console.log('Products table created')
}

const tableCreateSales = async () => {
  const db = await initalizeSqlDB()
  const tableQuery = `
  CREATE TABLE IF NOT EXISTS Sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quantity INTEGER NOT NULL,
  totalRevenue REAL NOT NULL,
  region TEXT,
  category TEXT,
  reportDate DATE DEFAULT CURRENT_DATE,

  customerId INTEGER NOT NULL,
  productId INTEGER NOT NULL,

  FOREIGN KEY (customerId) REFERENCES Customers(id) ON DELETE CASCADE,
  FOREIGN KEY (productId) REFERENCES Products(id) ON DELETE CASCADE
);
 `
  await db.run(tableQuery)
  console.log('sales table created')
}

const tableCraeteAnalystics = async () => {
  const db = await initalizeSqlDB()
  const tableQuery = `
  CREATE TABLE IF NOT EXISTS AnalyticsReports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        startDate TEXT,
        endDate TEXT,
        totalRevenue REAL,
        totalOrders INTEGER,
        avgOrderValue REAL,
        topProducts TEXT,
        topCustomers TEXT,
        regionWiseStats TEXT,
        createdAt TEXT
      );
 `
  await db.run(tableQuery)
  console.log('Analytics table created')
}

const insertCustomersQuery = async () => {
  const db = await initalizeSqlDB()
  const insertQuery = `
  INSERT INTO Customers (name, email, phone) VALUES
('Samba Raju', 'samba@test.com', '9876543210'),
('Anita Sharma', 'anita@test.com', '9876500001'),
('Ravi Kumar', 'ravi@test.com', '9876500002'),
('Priya Verma', 'priya@test.com', '9876500003'),
('Arjun Nair', 'arjun@test.com', '9876500004'),
('Neha Gupta', 'neha@test.com', '9876500005'),
('Vikram Singh', 'vikram@test.com', '9876500006'),
('Meena Iyer', 'meena@test.com', '9876500007'),
('Rajesh Rao', 'rajesh@test.com', '9876500008'),
('Kavya Menon', 'kavya@test.com', '9876500009');
 `
  await db.run(insertQuery)
  console.log('Customers inserted')
}

const insertProductQuery = async () => {
  const db = await initalizeSqlDB()
  const insertQuery = `
     INSERT INTO Products (name, price, stock) VALUES
('Laptop', 55000, 10),
('Smartphone', 25000, 20),
('Headphones', 5000, 50),
('Keyboard', 1200, 30),
('Mouse', 800, 40),
('Monitor', 15000, 15),
('Charger', 500, 60),
('USB Cable', 200, 100),
('Backpack', 2000, 25),
('Smartwatch', 8000, 18);
    `
  await db.run(insertQuery)
  console.log('Products inserted')
}

const insertSalesData = async () => {
  const db = await initalizeSqlDB()
  const regions = ['Hyderabad', 'Delhi', 'Mumbai', 'Chennai', 'Bangalore']
  const categories = ['Electronics', 'Accessories']
  for (let i = 0; i < 120; i++) {
    const customerId = faker.random.number({min: 1, max: 10})
    const productId = faker.random.number({min: 1, max: 10})
    const quantity = faker.random.number({min: 1, max: 10})
    const product = await db.get('SELECT price FROM Products WHERE id = ?', [
      productId,
    ])
    if (!product) continue
    const totalRevenue = product.price * quantity
    const insertQuery = `
     INSERT INTO Sales (quantity, totalRevenue, region, category, reportDate, customerId, productId)
     VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    await db.run(insertQuery, [
      quantity,
      totalRevenue,
      faker.random.arrayElement(regions),
      faker.random.arrayElement(categories),
      faker.date
        .between('2023-01-01', '2025-12-31')
        .toISOString()
        .split('T')[0],
      customerId,
      productId,
    ])
  }
  console.log('120 random sales inserted!')
}

insertSalesData()
