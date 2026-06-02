# Super Admin Backend APIs

## Authentication

### Login
- **URL**: `/api/v1/superadmin/login`
- **Method**: `POST`
- **Body**: `{ "email": "super@admin.com", "password": "password123" }`
- **Returns**: JWT Token and SuperAdmin profile

### Get Profile
- **URL**: `/api/v1/superadmin/profile`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`
- **Returns**: SuperAdmin profile

---

## Dashboard

### Get Dashboard Stats
- **URL**: `/api/v1/superadmin/dashboard`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`
- **Returns**: Gym counts (total, active, pending, suspended, expired) and Revenue stats (Total, MRR, ARR).

---

## Gym Requests

### Get All Requests
- **URL**: `/api/v1/superadmin/gym-requests`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

### Approve Request
- **URL**: `/api/v1/superadmin/gym-requests/:id/approve`
- **Method**: `PUT`
- **Headers**: `Authorization: Bearer <token>`
- **Behavior**: Creates Tenant in `pending_payment` status and creates the Gym Admin user.

### Reject Request
- **URL**: `/api/v1/superadmin/gym-requests/:id/reject`
- **Method**: `PUT`
- **Headers**: `Authorization: Bearer <token>`

---

## Tenants (Gyms)

### Get All Gyms
- **URL**: `/api/v1/superadmin/gyms`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

### Get Gym By ID
- **URL**: `/api/v1/superadmin/gyms/:id`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

### Update Gym Status
- **URL**: `/api/v1/superadmin/gyms/:id/status`
- **Method**: `PUT`
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ "status": "active" }` (Valid: pending, approved, active, suspended, rejected, expired, pending_payment, trial)

---

## Subscriptions & Plans

### Get All Plans
- **URL**: `/api/v1/superadmin/plans`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

### Get All Subscriptions
- **URL**: `/api/v1/superadmin/subscriptions`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

---

## Revenue

### Get Monthly Revenue (MRR)
- **URL**: `/api/v1/superadmin/revenue/monthly`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`

### Get Yearly Revenue (ARR)
- **URL**: `/api/v1/superadmin/revenue/yearly`
- **Method**: `GET`
- **Headers**: `Authorization: Bearer <token>`
