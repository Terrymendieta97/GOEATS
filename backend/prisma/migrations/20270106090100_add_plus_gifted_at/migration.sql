-- El admin regaló Plus a mano: guardamos cuándo, para que ese Plus no tenga fin ni se apague solo
ALTER TABLE "User" ADD COLUMN "plusGiftedAt" TIMESTAMP(3);
