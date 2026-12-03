-- CreateIndex
CREATE INDEX `transactions_status_transaction_date_idx` ON `transactions`(`status`, `transaction_date`);

-- CreateIndex
CREATE INDEX `transactions_user_id_status_transaction_date_idx` ON `transactions`(`user_id`, `status`, `transaction_date`);

-- CreateIndex
CREATE INDEX `products_is_active_stock_idx` ON `products`(`is_active`, `stock`);
