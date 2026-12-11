// Blocks NoSQL operator injection ({"email": {"$gt": ""}}) by stripping keys that
// start with "$" or contain ".". Mutates in place because req.query is read-only in Express 5.
const clean = (obj) => {
  if (!obj || typeof obj !== "object") return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete obj[key];
    } else {
      clean(obj[key]);
    }
  }
};

const sanitize = (req, res, next) => {
  clean(req.body);
  clean(req.params);
  clean(req.query);
  next();
};

export default sanitize;
