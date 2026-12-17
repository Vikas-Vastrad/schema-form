import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { MatMenuModule } from "@angular/material/menu";
import { Auth } from "./auth";

@Component({
  selector: "app-account",
  imports: [FormsModule, MatMenuModule],
  template: ` @if (auth.user(); as user) {
    <button
      class="profile"
      aria-label="Account menu"
      [matMenuTriggerFor]="menu"
    >
      <span class="avatar">{{ user.name[0].toUpperCase() }}</span>
      <span class="details"
        >{{ user.name }}<small>{{ user.email }}</small></span
      >
      <i aria-hidden="true" class="bi bi-chevron-down"></i>
    </button>
    <mat-menu #menu="matMenu" class="account-panel" xPosition="before">
      <div class="summary">
        <span class="avatar" aria-hidden="true">{{
          user.name[0].toUpperCase()
        }}</span>
        <div>
          <b>{{ user.name }}</b
          ><small>{{ user.email }}</small>
        </div>
      </div>
      <button mat-menu-item (click)="reset(); box.showModal()">
        <i aria-hidden="true" class="bi bi-key"></i> Change password
      </button>
      <button mat-menu-item class="logout" (click)="auth.logout()">
        <i aria-hidden="true" class="bi bi-box-arrow-right"></i> Log out
      </button>
    </mat-menu>
    <dialog #box aria-labelledby="change-title" (close)="reset()">
      <h3 id="change-title">Change password</h3>
      @if (done) {
        <p role="status">Password updated.</p>
        <button (click)="box.close()">Done</button>
      } @else {
        <form (ngSubmit)="update()" ngNativeValidate>
          <label
            >Current password<input
              type="password"
              autocomplete="current-password"
              required
              name="current"
              [(ngModel)]="current"
          /></label>
          <label
            >New password<input
              type="password"
              autocomplete="new-password"
              required
              placeholder="At least 8 characters"
              name="next"
              [(ngModel)]="next"
          /></label>
          <label
            >Confirm new password<input
              type="password"
              autocomplete="new-password"
              required
              name="confirm"
              [(ngModel)]="confirm"
          /></label>
          <small role="alert" class="text-danger">{{ error }}</small>
          <div class="bar mt-4">
            <button type="button" (click)="box.close()">Cancel</button>
            <button class="update" [disabled]="busy">Update password</button>
          </div>
        </form>
      }
    </dialog>
  }`,
  styles: `
    :host {
      margin-left: auto;
      min-width: 0;
    }
    button.profile {
      display: flex;
      align-items: center;
      gap: 10px;
      border: 0;
      padding: 3px;
      text-align: left;
    }
    .avatar {
      background: #d8efe9;
      color: #07685b;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 17px;
    }
    .details,
    .details small {
      max-width: 175px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    small {
      font-size: 13px;
    }
    .summary {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 8px 15px;
      margin-bottom: 6px;
      border-bottom: 1px solid #dce5e4;
      overflow-wrap: anywhere;
    }
    .avatar {
      flex-shrink: 0;
      font-weight: 600;
    }
    .profile[aria-expanded="true"] {
      background: #edf6f3;
    }
    .profile[aria-expanded="true"] i {
      transform: rotate(180deg);
    }
    dialog {
      border: none;
      border-radius: 18px;
      padding: 28px;
      width: min(420px, 94vw);
      color: #192f35;
    }
    dialog::backdrop {
      background: #142e3866;
    }
    button.update {
      color: white;
      background: #086c60;
    }
    @media (max-width: 1200px) {
      .details {
        display: none;
      }
    }
    :host-context(.mast) .details {
      display: block;
    }
    @media (max-width: 500px) {
      :host-context(.mast) .details {
        display: none;
      }
    }
  `,
})
export class AccountMenu {
  auth = inject(Auth);
  current = "";
  next = "";
  confirm = "";
  error = "";
  done = false;
  busy = false;
  reset() {
    this.current = this.next = this.confirm = this.error = "";
    this.done = false;
  }
  async update() {
    if (this.busy) return;
    this.busy = true;
    try {
      this.error = await this.auth.change(
        this.current,
        this.next,
        this.confirm,
      );
      this.done = !this.error;
    } catch {
      this.error = "Could not save your password. Try again.";
    } finally {
      this.busy = false;
    }
  }
}
