import { AccountMenu } from "./account";
import { Component, inject } from "@angular/core";
import {
  FormControl,
  FormRecord,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { RouterLink, ActivatedRoute } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Store, current, options, Field } from "./store";
@Component({
  imports: [AccountMenu, ReactiveFormsModule, RouterLink, MatButtonModule],
  templateUrl: "renderer.html",
})
export default class Renderer {
  db = inject(Store);
  s = current();
  options = options;
  preview = inject(ActivatedRoute).snapshot.routeConfig?.path === "preview/:id";
  group = new FormRecord<FormControl>({});
  done = false;
  mobile = false;
  constructor() {
    for (const f of this.s?.fields ?? []) {
      const check = ["toggle", "checkbox"].includes(f.kind);
      const rules = [];
      if (f.required)
        rules.push(check ? Validators.requiredTrue : Validators.required);
      if (f.kind === "email") rules.push(Validators.email);
      if (f.min != null)
        rules.push(
          f.kind === "number"
            ? Validators.min(f.min)
            : Validators.minLength(f.min),
        );
      if (f.max != null)
        rules.push(
          f.kind === "number"
            ? Validators.max(f.max)
            : Validators.maxLength(f.max),
        );
      this.group.addControl(f.id, new FormControl(check ? false : null, rules));
    }
    this.sync();
    this.group.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.sync());
  }
  sync() {
    for (const f of this.s?.fields ?? []) {
      const c = this.group.controls[f.id],
        parent = this.group.controls[f.source];
      const show = !f.source || (parent?.enabled && parent.value === f.match);
      if (show && c.disabled) c.enable({ emitEvent: false });
      if (!show && c.enabled) c.disable({ emitEvent: false });
    }
  }
  file(f: Field, input: HTMLInputElement) {
    this.group.controls[f.id].setValue(input.files?.[0]?.name ?? null);
  }
  submit() {
    this.group.markAllAsTouched();
    if (!this.s || this.group.invalid) return;
    if (this.preview) {
      this.done = true;
      return;
    }
    const answers = this.s.fields
      .filter((f) => this.group.controls[f.id].enabled && f.kind !== "password")
      .map((f) => ({
        label: f.label,
        value: String(this.group.controls[f.id].value ?? ""),
      }));
    this.done = this.db.commit(this.db.forms(), [
      { form: this.s.id, date: new Date().toLocaleString(), answers },
      ...this.db.entries(),
    ]);
  }
}
