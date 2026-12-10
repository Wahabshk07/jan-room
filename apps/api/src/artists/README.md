# Artists API

Owns the authenticated artist profile used by the separate artist web application.

- `GET /api/v1/artists/me` returns the current user's artist profile or null.
- `PUT /api/v1/artists/me` creates or updates the current user's profile.
- Every route requires the existing access-token guard. A user can only read or modify their own profile.

This is identity/profile onboarding only. It does not imply artist verification, publishing approval, streaming analytics, or earnings.