const rules = {
  email: {
    required: true,
    regex: /^\S+@\S+\.\S+$/,
    message: "Invalid email format",
  },
  password: {
    required: true,
    minLength: 6,
    message: "Password must be at least 6 characters",
  },
};

const validate = (data, fields) => {
  const errors = {};
  for (const field of fields) {
    const rule = rules[field];
    if (rule) {
      if (rule.required && (!data[field] || data[field].trim() === "")) {
        errors[field] = `${field} is required`;
      } else if (rule.regex && !rule.regex.test(data[field])) {
        errors[field] = rule.message;
      } else if (rule.minLength && data[field].length < rule.minLength) {
        errors[field] = rule.message;
      }
    }
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

module.exports = {
  validateRegister: (data) => validate(data, ["email", "password"]),
  validateLogin: (data) => validate(data, ["email", "password"]),
};

