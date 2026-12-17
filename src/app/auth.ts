import { Injectable, signal } from "@angular/core";

interface Account {
  id: string;
  email: string;
  name: string;
  salt: string;
  hash: string;
}

async function digest(password: string, salt: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 600000,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

@Injectable({ providedIn: "root" })
export class Auth {
  user = signal<Pick<Account, "name" | "email" | "id"> | null>(null);
  private session = "formforge.session";
  private database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("formforge.accounts", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("users", { keyPath: "email" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  private async find(email: string) {
    const db = await this.database;
    return new Promise<Account | undefined>((resolve, reject) => {
      const req = db.transaction("users").objectStore("users").get(email);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private async write(account: Account, register: boolean) {
    const db = await this.database;
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction("users", "readwrite");
      const users = tx.objectStore("users");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      if (register) {
        const count = users.count();
        count.onsuccess = () => {
          if (!count.result) account.id = "legacy";
          users.add(account);
        };
      } else users.put(account);
    });
  }

  private signIn({ id, name, email, salt }: Account) {
    sessionStorage.setItem(this.session, JSON.stringify({ email, salt }));
    this.user.set({ id, name, email });
  }
  async restore() {
    try {
      const raw = sessionStorage.getItem(this.session);
      if (raw) {
        const session = JSON.parse(raw);
        const account = await this.find(session.email);
        if (account && account.salt === session.salt) this.signIn(account);
      }
    } catch {
      this.user.set(null);
    }
  }
  async enter(email: string, password: string, name?: string) {
    email = email.trim().toLowerCase();
    const existing = await this.find(email);
    if (name !== undefined) {
      if (existing) return "This email is already registered. Log in instead.";
      if (!name.trim()) return "Enter your name.";
      if (password.length < 8) return "Use at least 8 characters.";
      const salt = crypto.randomUUID();
      const account = {
        name: name.trim(),
        email,
        id: crypto.randomUUID(),
        salt,
        hash: await digest(password, salt),
      };
      await this.write(account, true);
      this.signIn(account);
    } else {
      if (
        !existing ||
        (await digest(password, existing.salt)) !== existing.hash
      )
        return "Incorrect email or password.";
      this.signIn(existing);
    }
    return "";
  }
  async change(current: string, next: string, confirm: string) {
    const account = await this.find(this.user()!.email);
    if (!account || (await digest(current, account.salt)) !== account.hash)
      return "Current password is incorrect.";
    if (next.length < 8) return "Use at least 8 characters.";
    if (next === current) return "Choose a different password.";
    if (next !== confirm) return "New passwords do not match.";
    const salt = crypto.randomUUID();
    const updated = { ...account, salt, hash: await digest(next, salt) };
    await this.write(updated, false);
    this.signIn(updated);
    return "";
  }
  logout() {
    sessionStorage.removeItem(this.session);
    this.user.set(null);
    history.replaceState(null, "", location.pathname + location.search + "#/");
    setTimeout(() => location.reload(), 0);
  }
}
