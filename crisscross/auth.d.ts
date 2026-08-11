declare module '#auth-utils' {
  /** There is exactly one account — the site admin — so the session carries
   * a role and nothing else. No personal data is stored in the cookie. */
  interface User {
    role: 'admin'
  }
}

export {}
