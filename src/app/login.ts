import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Auth } from "./auth";

@Component({
  selector: "app-login",
  imports: [FormsModule],
  styleUrl: "login.scss",
  template: ` <main class="entrance">
    <section class="access">
      <strong><i class="bi bi-layers-fill"></i>FormForge</strong>
      <h1>{{ register ? "Create an account" : "Welcome back" }}</h1>
      <small>{{
        register
          ? "Set up your workspace in this browser."
          : "Log in to your local workspace."
      }}</small>
      <div class="filters">
        <button [attr.aria-pressed]="!register" (click)="switchMode(false)">
          Log in
        </button>
        <button [attr.aria-pressed]="register" (click)="switchMode(true)">
          Register
        </button>
      </div>
      <form (ngSubmit)="submit()" ngNativeValidate>
        @if (register) {
          <label
            >Full name<input
              name="name"
              autocomplete="name"
              placeholder="Your name"
              maxlength="80"
              required
              [(ngModel)]="name"
          /></label>
        }
        <label
          >Email address<input
            type="email"
            name="email"
            autocomplete="email"
            placeholder="you@example.com"
            required
            [(ngModel)]="email"
        /></label>
        <label for="password">Password</label>
        <div class="secret">
          <input
            id="password"
            name="password"
            [type]="show ? 'text' : 'password'"
            [attr.autocomplete]="register ? 'new-password' : 'current-password'"
            [placeholder]="
              register ? 'At least 8 characters' : 'Enter your password'
            "
            required
            [(ngModel)]="password"
          />
          <button
            type="button"
            [attr.aria-label]="show ? 'Hide password' : 'Show password'"
            (click)="show = !show"
          >
            <i
              class="bi"
              [class.bi-eye]="!show"
              [class.bi-eye-slash]="show"
            ></i>
          </button>
        </div>
        @if (error) {
          <small role="alert" class="text-danger">{{ error }}</small>
        }
        <button class="primary" [disabled]="busy">
          {{ busy ? "Please wait…" : register ? "Create account" : "Log in" }}
          <i class="bi bi-arrow-right"></i>
        </button>
      </form>
    </section>
    <aside>
      <span class="eyebrow">FORM BUILDER</span>
      <h2>From questions<br />to <em>answers.</em></h2>
      <p>
        Build a form, test the experience and review responses in one workspace.
      </p>
      <div>
        <i class="bi bi-ui-checks"></i
        ><span><b>Design your form</b>Drag and drop fields into place.</span>
      </div>
      <div>
        <i class="bi bi-signpost-split"></i
        ><span
          ><b>Ask relevant questions</b>Show fields based on earlier
          answers.</span
        >
      </div>
      <div>
        <i class="bi bi-inbox"></i
        ><span
          ><b>Review responses</b>Publish locally and export answers as
          JSON.</span
        >
      </div>
      <footer>
        <i class="bi bi-laptop"></i> Accounts and forms stay in this browser.
      </footer>
    </aside>
  </main>`,
})
export class Login {
  auth = inject(Auth);
  register = false;
  show = false;
  busy = false;
  name = "";
  email = "";
  password = "";
  error = "";
  switchMode(value: boolean) {
    if (this.busy || value === this.register) return;
    this.register = value;
    this.show = false;
    this.password = this.error = "";
  }
  async submit() {
    if (this.busy) return;
    this.busy = true;
    try {
      this.error = await this.auth.enter(
        this.email,
        this.password,
        this.register ? this.name : undefined,
      );
    } catch {
      this.error =
        "Unable to access accounts. Check browser storage and use HTTPS or localhost.";
    } finally {
      this.busy = false;
    }
  }
}
