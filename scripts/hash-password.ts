/**
 * Админы нууц үгийн hash үүсгэнэ:  npm run admin:hash
 * Гарсан мөрийг `.env.local`-д `ADMIN_PASSWORD_HASH=...` болгон хуулна.
 * Нууц үг дэлгэц дээр харагдахгүй, shell-ийн түүхэнд үлдэхгүй.
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";

import { hashPassword } from "../src/lib/auth/password.ts";

let muted = false;
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!muted) process.stdout.write(chunk);
    callback();
  },
});

function ask(question: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
  }).finally(() => {
    muted = false;
  }) as Promise<string>;
}

const password = await ask("Шинэ нууц үг (12+ тэмдэгт): ");
if (password.length < 12) {
  console.error("Нууц үг дор хаяж 12 тэмдэгт байх ёстой.");
  process.exit(1);
}
const again = await ask("Дахин оруулна уу: ");
if (password !== again) {
  console.error("Нууц үг таарсангүй.");
  process.exit(1);
}

console.log("\n.env.local файлд нэмнэ үү:\n");
console.log(`ADMIN_PASSWORD_HASH=${await hashPassword(password)}`);
