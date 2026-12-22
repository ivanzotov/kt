CREATE TABLE carts (id bigint PRIMARY KEY, book text NOT NULL, total numeric NOT NULL, changed_at timestamptz NOT NULL);
CREATE TABLE payments (id text PRIMARY KEY, cart_id bigint NOT NULL REFERENCES carts (id), amount numeric NOT NULL, returned boolean NOT NULL DEFAULT false);
CREATE TABLE orders (id bigint PRIMARY KEY, cart_id bigint NOT NULL UNIQUE REFERENCES carts (id), payment_id text NOT NULL REFERENCES payments (id));
