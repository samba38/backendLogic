const express=require('express')
const path=require('path')
const app=express() 
const {open}=require('sqlite')
const sqlite3=require('sqlite3')
const cors=require('cors')
app.use(express.json())
app.use(cors()) 

let db=null

const dbPath=path.join(__dirname,'data.db')

const initializeDBAndServer=async ()=>{
  try{
   db= await open({
    filename:dbPath,
    driver:sqlite3.Database
   })
   app.listen(3000, ()=>{
    console.log('Server Running at http://localhost:3000/')
   })
  } catch(e){
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

// ---------------------- Customers ----------------------
app.get('/customers/', async (request, response) =>{
 const selectQuery=`
  SELECT * FROM Customers ORDER BY id;
 `
 const customers=await db.all(selectQuery)
 response.send(customers)
})

app.get('/customers/:id', async (request, response) =>{
  const {id}=request.params 
  const selectQuery=`
   SELECT * FROM Customers WHERE id=${id};
  `;
  const customer=await db.get(selectQuery)
  response.send(customer)
})


// ---------------------- Products -------------------
app.get('/products/', async (request, response) =>{
  const selectQuery=`
   SELECT * FROM Products ORDER BY id;
  `
  const products=await db.all(selectQuery)
  response.send(products)
})

app.get('/products/:id', async (request, response) =>{
  const {id}=request.params
  const selectQuery=`
   SELECT * FROM Products WHERE id=${id};
  `
  const product=await db.get(selectQuery)
  response.send(product)
})


// ---------------------- Sales ----------------------
app.get('/sales/', async (request, response) =>{
  const selectQuery=`
   SELECT * FROM Sales ORDER BY id;
  `
  const sales=await db.all(selectQuery)
  response.send(sales)
})


// ---------------------- Analytics ----------------------
// Total Revenue
app.get('/analytics/revenue', async (request, response) =>{
  const {startDate, endDate}= request.query
  if (!startDate || !endDate){
    response.status(400)
    response.send('Invalid start date or end date')
  } else{
    const selectQuery=`
     SELECT SUM(totalRevenue) AS totalRevenue
     FROM Sales
     WHERE reportDate BETWEEN ? AND ?;
    `;
    const revenue=await db.get(selectQuery, [startDate, endDate])
    response.send(revenue)
    
  }
})

// Top Products
app.get('/analytics/top-products', async (request, response) =>{
 const {startDate, endDate, limit=5}=request.query 
 const selectQuery=`
  SELECT productId, SUM(quantity) AS totalSold
  FROM Sales
  WHERE reportDate BETWEEN ? AND ?
  GROUP BY productId
  ORDER BY totalSold DESC
  LIMIT ?;
 `;
 const topProducts=await db.all(selectQuery, [startDate, endDate, limit])
 response.send(topProducts)
})

// Top Customers
app.get('/analytics/top-customers', async (request, response) =>{
 const {startDate, endDate, limit=5}=request.query 
 const selectQuery=`
  SELECT customerId, SUM(totalRevenue) AS totalSpent
  FROM Sales
  WHERE reportDate BETWEEN ? AND ?
  GROUP BY customerId
  ORDER BY totalSpent DESC
  LIMIT ?;
 `;
 const topCustomers=await db.all(selectQuery, [startDate, endDate, limit])
 response.send(topCustomers)
})

// Region-wise Revenue
app.get('/analytics/region-revenue', async (request, response) =>{
 const {startDate, endDate}=request.query
 const selectQuery=`
  SELECT region, SUM(totalRevenue) AS revenue
  FROM Sales
  WHERE reportDate BETWEEN ? AND ?
  GROUP BY region;
 `;
 const regionRevenue=await db.all(selectQuery, [startDate, endDate])
 response.send(regionRevenue)
})

// Total Average
app.get('/analytics/average', async (request, response) =>{
  const {startDate, endDate}= request.query 
  const revenue = await db.get(
    `SELECT SUM(totalRevenue) AS totalRevenue FROM Sales WHERE reportDate BETWEEN ? AND ?;`,
    [startDate, endDate]
  )
  const orders = await db.get(
    `SELECT COUNT(*) AS totalOrders FROM Sales WHERE reportDate BETWEEN ? AND ?;`,
    [startDate, endDate]
  );
  const avgOrderValue =
    orders.totalOrders > 0 ? revenue.totalRevenue / orders.totalOrders : 0;
  response.send({ avgOrderValue });
})

app.get('/analytics/orders', async (request, response) =>{
 const {startDate, endDate}=request.query
 const selectQuery=`
  SELECT COUNT(*) AS totalOrders
  FROM Sales
  WHERE reportDate BETWEEN ? AND ?;
 `;
 const orders=await db.get(selectQuery, [startDate, endDate])
 response.send(orders)
})

// Report Genration 
app.post('/analytics/generate-report', async (request, response) =>{
  const {startDate, endDate}= request.body 
  if (!startDate || !endDate) {
    response.status(400)
    response.send('Invalid start date or end date')
  } else{
    const revenue = await db.get(
    `SELECT SUM(totalRevenue) AS totalRevenue FROM Sales WHERE reportDate BETWEEN ? AND ?;`,
    [startDate, endDate]
  );
    const orders = await db.get(
    `SELECT COUNT(*) AS totalOrders FROM Sales WHERE reportDate BETWEEN ? AND ?;`,
    [startDate, endDate]
  );
   const avgOrderValue =
    orders.totalOrders > 0 ? revenue.totalRevenue / orders.totalOrders : 0;
    const topProducts = await db.all(
    `SELECT productId, SUM(quantity) AS totalSold
     FROM Sales
     WHERE reportDate BETWEEN ? AND ?
     GROUP BY productId
     ORDER BY totalSold DESC
     LIMIT 5;`,
    [startDate, endDate]
  );

  // Top Customers
  const topCustomers = await db.all(
    `SELECT customerId, SUM(totalRevenue) AS totalSpent
     FROM Sales
     WHERE reportDate BETWEEN ? AND ?
     GROUP BY customerId
     ORDER BY totalSpent DESC
     LIMIT 5;`,
    [startDate, endDate]
  );

  // Region-wise Stats
  const regionWiseStats = await db.all(
    `SELECT region, SUM(totalRevenue) AS revenue
     FROM Sales
     WHERE reportDate BETWEEN ? AND ?
     GROUP BY region;`,
    [startDate, endDate]
  );

  // Save report
  const createdAt = new Date().toISOString();
   const insertQuery = `
    INSERT INTO AnalyticsReports (startDate, endDate, totalRevenue, totalOrders, avgOrderValue, topProducts, topCustomers, regionWiseStats, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
  `;
   const report = await db.run(insertQuery, [
    startDate,
    endDate,
    revenue.totalRevenue,
    orders.totalOrders,
    avgOrderValue,
    JSON.stringify(topProducts),
    JSON.stringify(topCustomers),
    JSON.stringify(regionWiseStats),
    createdAt,
  ]);
  response.send({ reportId: report.lastID });
  }

})

app.get('/analytics/reports', async (request, response) =>{
  const selectQuery=`
   SELECT * FROM AnalyticsReports ORDER BY id;
  `;
  const reports= await db.all(selectQuery) 
  const parsedReports = reports.map(report => ({
      ...report,
      topProducts: JSON.parse(report.topProducts),
      topCustomers: JSON.parse(report.topCustomers),
      regionWiseStats: JSON.parse(report.regionWiseStats),
    }));
  response.send(parsedReports)
  
})