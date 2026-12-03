-- Harden live database tables that existed before Prisma migration history was available.
ALTER TABLE `users`
  MODIFY `name` VARCHAR(100) NOT NULL,
  MODIFY `username` VARCHAR(50) NOT NULL,
  MODIFY `password` VARCHAR(255) NOT NULL,
  MODIFY `role` INTEGER NOT NULL,
  MODIFY `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  MODIFY `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3);

ALTER TABLE `categories`
  MODIFY `name` VARCHAR(100) NOT NULL,
  MODIFY `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  MODIFY `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3);

ALTER TABLE `products`
  MODIFY `category_id` INTEGER NOT NULL,
  MODIFY `code` VARCHAR(50) NOT NULL,
  MODIFY `name` VARCHAR(150) NOT NULL,
  MODIFY `price` DECIMAL(12, 2) NOT NULL,
  MODIFY `stock` DECIMAL(10, 2) NOT NULL DEFAULT 0,
  MODIFY `unit` VARCHAR(30) NOT NULL,
  ADD COLUMN `is_active` BOOLEAN NOT NULL DEFAULT true,
  MODIFY `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  MODIFY `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3);

ALTER TABLE `transactions`
  MODIFY `invoice_number` VARCHAR(50) NOT NULL,
  MODIFY `user_id` INTEGER NOT NULL,
  MODIFY `transaction_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  MODIFY `subtotal` DECIMAL(12, 2) NOT NULL,
  MODIFY `discount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
  MODIFY `tax` DECIMAL(12, 2) NOT NULL DEFAULT 0,
  MODIFY `grandtotal` DECIMAL(12, 2) NOT NULL,
  MODIFY `payment` DECIMAL(12, 2) NOT NULL,
  CHANGE COLUMN `change` `change_amount` DECIMAL(12, 2) NOT NULL,
  ADD COLUMN `status` ENUM('completed', 'void') NOT NULL DEFAULT 'completed',
  MODIFY `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  ADD COLUMN `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3);

ALTER TABLE `transaction_items`
  MODIFY `transaction_id` INTEGER NOT NULL,
  MODIFY `product_id` INTEGER NOT NULL,
  MODIFY `price` DECIMAL(12, 2) NOT NULL,
  MODIFY `quantity` DECIMAL(10, 2) NOT NULL,
  MODIFY `subtotal` DECIMAL(12, 2) NOT NULL;

ALTER TABLE `users` ADD UNIQUE INDEX `users_username_key` (`username`);
ALTER TABLE `products` ADD UNIQUE INDEX `products_code_key` (`code`);
ALTER TABLE `transactions` ADD UNIQUE INDEX `transactions_invoice_number_key` (`invoice_number`);

ALTER TABLE `products` ADD INDEX `products_category_id_idx` (`category_id`);
ALTER TABLE `transactions`
  ADD INDEX `transactions_user_id_idx` (`user_id`),
  ADD INDEX `transactions_transaction_date_idx` (`transaction_date`);
ALTER TABLE `transaction_items`
  ADD INDEX `transaction_items_transaction_id_idx` (`transaction_id`),
  ADD INDEX `transaction_items_product_id_idx` (`product_id`);

ALTER TABLE `products`
  ADD CONSTRAINT `products_category_id_fkey`
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `transactions`
  ADD CONSTRAINT `transactions_user_id_fkey`
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `transaction_items`
  ADD CONSTRAINT `transaction_items_transaction_id_fkey`
  FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `transaction_items_product_id_fkey`
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;
