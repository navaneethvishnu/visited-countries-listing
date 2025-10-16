import express from "express";
import bodyParser from "body-parser";
import pg from "pg";

const app = express();
const port = 3000;

const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "world",
  password: "1328",
  port: 5432,
});
db.connect();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

let users = [];
let currentUserId = 1;

//for getting user data of single user
async function checkUserdata() {
  const result = await db.query("SELECT * FROM users WHERE id = $1", [
    currentUserId,
  ]);
  let userData = [];
  userData.push(result.rows[0]);
  return userData;
}

//for getting visited countries data of a single user
async function checkVisisted() {
  const result = await db.query(
    "SELECT country_code FROM visited_countries WHERE user_id = $1",
    [currentUserId]
  );
  let countries = [];
  result.rows.forEach((country) => {
    countries.push(country.country_code);
  });
  return countries;
}

//updating users list data when page loading and reloading
async function allUsers() {
  const result = await db.query("SELECT * FROM users");
  const usersin = [];
  result.rows.forEach((item) => {
    usersin.push(item);
  });
  users = usersin;
}

//home page with user data of first user if no users data new user join page render
app.get("/", async (req, res) => {
  await allUsers();
  console.log(users.length);
  if (users.length > 0) {
    const userData = await checkUserdata();
    const countries = await checkVisisted();
    console.log(countries);
    res.render("index.ejs", {
      countries: countries,
      total: countries.length,
      users: users,
      color: userData[0].color,
    });
  } else {
    res.render("new.ejs");
  }
});

//adding new country by users
app.post("/add", async (req, res) => {
  const input = req.body["country"];
  const userData = await checkUserdata();
  const userID = userData[0].id;

  try {
    const result = await db.query(
      `SELECT country_code, country_name
   FROM countries
   WHERE LOWER(country_name) = LOWER($1)
   UNION
   SELECT country_code, country_name
   FROM countries
   WHERE LOWER(country_name) ILIKE '%' || $1 || '%'
   LIMIT 1;`,
      [input.toLowerCase()]
    );
    console.log(result.rows);
    const data = result.rows[0];
    const countryCode = data.country_code;
    try {
      const check = await db.query(
        "SELECT * FROM visited_countries WHERE country_code = $1 AND user_id = $2",
        [countryCode, userID]
      );
      if (check.rows.length === 0) {
        await db.query(
          "INSERT INTO visited_countries (country_code,user_id) VALUES ($1,$2)",
          [countryCode, userID]
        );
        console.log(`successfully added ${countryCode}`);
        res.redirect("/");
      } else {
        console.log("this country was alredy added");
        res.redirect("/");
      }
    } catch (err) {
      console.log(err, "having some trouble to insert this into database");
      res.redirect("/");
    }
  } catch (err) {
    console.log("user entered country name having error");
    res.redirect("/");
  }
});

//selected user data shows
app.post("/user", async (req, res) => {
  const check = req.body.add;
  if (check == "new") {
    res.render("new.ejs");
  } else {
    currentUserId = req.body.user;
    res.redirect("/");
  }
});

app.post("/new", async (req, res) => {
  const name = req.body.name;
  const color = req.body.color;
  const result = await db.query(
    "INSERT INTO users (name,color) VALUES ($1,$2) RETURNING *",
    [name, color]
  );
  console.log(result.rows);
  const userId = result.rows[0].id;
  currentUserId = userId;
  res.redirect("/");
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
