function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function isValidPassword(password) {
  const re = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  return re.test(password);
}

function isNotEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

module.exports = {
  isValidEmail,
  isValidPassword,
  isNotEmpty,
};