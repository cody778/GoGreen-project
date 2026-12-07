export function validateUsername(username: string) {
  if (!username) {
    return "Enter a username.";
  }

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return "Use 3–20 letters, numbers or underscores.";
  }
}

export function validateEmail(email: string) {
  if (!email) {
    return "Enter your email.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email, like name@email.com.";
  }
}

export function validatePassword(password: string) {
  if (!password) {
    return "Enter a password.";
  }

  if (password.length < 8) {
    return "Use at least 8 characters.";
  }

  if (password.length > 72) {
    return "Use 72 characters or fewer.";
  }
}
