# Data model and security rules

## Collections

```ts
// packages/shared/src/types.ts
export type Role = 'customer' | 'dealer' | 'admin';
export type DealerStatus = 'pending' | 'approved' | 'rejected';
export type Category = 'purifier' | 'dispenser' | 'pump' | 'filter' | 'spare';
export type OrderStatus = 'pending_payment' | 'paid' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type ServiceType = 'installation' | 'repair' | 'filter_change' | 'amc';
export type ServiceStatus = 'open' | 'assigned' | 'completed' | 'cancelled';

export interface Address { label?: string; line: string; city?: string; pincode?: string; lat: number; lng: number; }

export interface UserDoc {
  uid: string; role: Role; name: string; email: string; phone: string;
  dealerStatus?: DealerStatus; businessName?: string; gstin?: string;
  fcmTokens: string[]; addresses: Address[];
  referralCode: string; referredBy?: string; walletCredit: number;
  createdAt: Timestamp;
}

export interface Product {
  id: string; name: string; slug: string; category: Category; brand: string;
  description: string; highlights: string[]; specs: Record<string, string>;
  mrp: number; price: number; dealerPrice: number; minDealerQty: number;
  stock: number; images: string[]; rating: number; reviewCount: number;
  featured: boolean; postedToSocialAt?: Timestamp | null;
}

export interface OrderItem { productId: string; name: string; image: string; qty: number; unitPrice: number; }

export interface Order {
  orderId: string; uid: string; customerName: string; customerPhone: string; customerEmail: string;
  role: 'customer' | 'dealer'; isBulk: boolean;
  items: OrderItem[]; subtotal: number; discount: number; total: number;
  address: Address; status: OrderStatus;
  razorpay: { orderId: string; paymentId?: string };
  statusHistory: { status: OrderStatus; at: Timestamp; by: string }[];
  createdAt: Timestamp; updatedAt: Timestamp;
}

export interface ServiceRequest {
  id: string; uid: string; customerName: string; phone: string;
  productId?: string; productName?: string; type: ServiceType;
  preferredDate: string; slot: 'morning' | 'afternoon' | 'evening';
  address: Address; notes?: string; status: ServiceStatus; technician?: string;
  createdAt: Timestamp;
}
```

## Pricing (single source of truth, `packages/shared/src/pricing.ts`)
- Customer unit price is `product.price`. Dealer unit price is `product.dealerPrice` (about 20–30% below retail), allowed only when `role==='dealer' && dealerStatus==='approved'`.
- Each dealer line needs `qty >= minDealerQty`. Reject with 400 otherwise.
- Referral discount: the first order with a valid `referredBy` gets 10% off, capped at ₹500. The referrer gets `walletCredit += 200` once the order is paid.
- The API recomputes everything. Any client-sent price is ignored.

## Catalog (55 items)
| Category | Count | Examples (use fictional brands) |
|---|---|---|
| purifier | 15 | RO+UV+UF under-sink, wall-mount RO 8L, alkaline RO, copper RO, UV-only, gravity purifier |
| dispenser | 10 | hot & cold floor-standing, tabletop, bottom-loading, with fridge cabinet, office dispenser |
| pump | 8 | RO booster pump 100 GPD, pressure pump, submersible, self-priming, inline pressure booster |
| filter | 12 | sediment cartridge, pre-carbon, post-carbon, RO membrane 80/100 GPD, UF membrane, alkaline cartridge, spun filter housing |
| spare | 10 | SMPS adapter, solenoid valve, float valve, UV lamp, flow restrictor, auto-cut switch, faucet, tubing set |

Image prompt template: `professional e-commerce product photograph of a {short visual description}, centered, pure white seamless background, soft studio lighting, high detail, photorealistic, no text, no logo, no watermark`. Generate 2–3 candidates per product and keep the cleanest. Reject garbled text and wrong objects.

## Firestore rules (`firebase/firestore.rules`)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    function signedIn() { return request.auth != null; }
    function isAdmin() { return signedIn() && request.auth.token.admin == true; }
    function isSelf(uid) { return signedIn() && request.auth.uid == uid; }

    match /products/{id} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /users/{uid} {
      allow read: if isSelf(uid) || isAdmin();
      // Self-create: may only be customer, or dealer in pending state.
      allow create: if isSelf(uid)
        && request.resource.data.role in ['customer', 'dealer']
        && (request.resource.data.role == 'customer' || request.resource.data.dealerStatus == 'pending')
        && request.resource.data.walletCredit == 0;
      // Self-update: cannot touch privileged fields.
      allow update: if isSelf(uid)
        && !request.resource.data.diff(resource.data).affectedKeys()
            .hasAny(['role', 'dealerStatus', 'walletCredit', 'referredBy', 'referralCode']);
      allow update, delete: if isAdmin();
    }

    match /orders/{id} {
      allow read: if (signedIn() && resource.data.uid == request.auth.uid) || isAdmin();
      allow write: if false; // only via Admin SDK in Vercel API
    }

    match /serviceRequests/{id} {
      allow read: if (signedIn() && resource.data.uid == request.auth.uid) || isAdmin();
      allow create: if signedIn() && request.resource.data.uid == request.auth.uid
        && request.resource.data.status == 'open';
      allow update: if isAdmin();
    }

    match /socialPosts/{id} { allow read: if isAdmin(); allow write: if false; }
    match /referrals/{id} { allow read: if isAdmin(); allow write: if false; }
  }
}
```

The Admin SDK bypasses these rules. The admin web UI uses the client SDK and relies on the `admin` claim set by `scripts/set-admin.ts <email>`. Users must sign out and back in, or force-refresh the token, after the claim is set.

## Indexes
- `orders`: `uid ASC, createdAt DESC` (customer history)
- `orders`: `status ASC, createdAt DESC` (admin filter)
- `serviceRequests`: `uid ASC, createdAt DESC`
- `users`: `role ASC, dealerStatus ASC` (admin dealers tab)
- `products`: `category ASC, price ASC`
