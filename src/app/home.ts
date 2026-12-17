import { AccountMenu } from "./account";
import { Component, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { Store, Schema, uid, validate, field, download } from "./store";
@Component({
  imports: [AccountMenu, FormsModule, RouterLink, MatButtonModule],
  templateUrl: "home.html",
})
export default class Home {
  db = inject(Store);
  router = inject(Router);
  query = "";
  selected = "";
  filter = "All forms";
  visibleForms() {
    const term = this.query.trim().toLowerCase();
    return this.db
      .forms()
      .filter(
        (s) =>
          (this.filter === "All forms" ||
            s.published === (this.filter === "Published")) &&
          (s.title || "Untitled").toLowerCase().includes(term),
      );
  }
  published() {
    return this.db.forms().filter((x) => x.published).length;
  }
  create(s?: Schema) {
    const draft = {
      id: uid(),
      published: false,
      title: s ? s.title + " copy" : "Untitled form",
      fields: s?.fields ?? [],
    };
    if (this.db.save(draft)) this.router.navigate(["/builder", draft.id]);
  }
  remove(s: Schema) {
    if (confirm("Delete " + s.title + " and all its responses?"))
      this.db.commit(
        this.db.forms().filter((x) => x.id !== s.id),
        this.db.entries().filter((e) => e.form !== s.id),
      );
  }
  entries(s: Schema) {
    return this.db.entries().filter((e) => e.form === s.id);
  }
  export(s: Schema) {
    download("responses.json", JSON.stringify(this.entries(s), null, 2));
  }
  async upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    input.value = "";
    try {
      if (file.size > 500000) throw Error();
      const data: Schema = JSON.parse(await file.text());
      if (
        typeof data.title !== "string" ||
        !Array.isArray(data.fields) ||
        data.fields.length > 300
      )
        throw Error();
      for (const f of data.fields) {
        for (const [key, value] of Object.entries(field("text"))) {
          const v = f[key as keyof typeof f];
          if (
            value === null
              ? v !== null && !Number.isFinite(v)
              : typeof v !== typeof value
          )
            throw Error();
        }
      }
      if (validate(data)) throw Error();
      this.create(data);
    } catch {
      alert(
        "Choose a valid FormForge JSON export with 1–300 fields under 500 KB.",
      );
    }
  }
}
