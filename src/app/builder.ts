import { templates, FormTemplate } from "./templates";
import { AccountMenu } from "./account";
import { Component, computed, inject, signal, OnDestroy } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink, Router } from "@angular/router";
import {
  DragDropModule,
  CdkDragDrop,
  moveItemInArray,
} from "@angular/cdk/drag-drop";
import { MatButtonModule } from "@angular/material/button";
import {
  Store,
  current,
  field,
  kinds,
  Kind,
  Field,
  Schema,
  validate,
  options,
  uid,
  download,
} from "./store";

@Component({
  imports: [
    AccountMenu,
    FormsModule,
    RouterLink,
    DragDropModule,
    MatButtonModule,
  ],
  templateUrl: "builder.html",
})
export default class Builder implements OnDestroy {
  db = inject(Store);
  router = inject(Router);
  original = current();
  form = signal<Schema>(
    this.original ?? { id: "", title: "", published: false, fields: [] },
  );
  selected = signal("");
  active = computed(() =>
    this.form().fields.find((f) => f.id === this.selected()),
  );
  kinds = kinds;
  templates = templates;
  showTemplates = false;

  applyTemplate(template: FormTemplate) {
    const { title, fields } = this.form();
    const added = template.fields();
    this.change({
      title:
        !fields.length && title === "Untitled form" ? template.name : title,
      fields: [...fields, ...added],
    });
    this.selected.set(added[0].id);
    this.showTemplates = false;
  }
  icons: Record<Kind, string> = {
    text: "type",
    email: "envelope",
    number: "hash",
    textarea: "text-paragraph",
    select: "menu-button",
    radio: "record-circle",
    checkbox: "check-square",
    date: "calendar3",
    multiselect: "list-check",
    toggle: "toggle-on",
    password: "lock",
    file: "paperclip",
  };
  options = options;
  past: Schema[] = [];
  future: Schema[] = [];
  status = signal("Saved locally");
  timer?: ReturnType<typeof setTimeout>;
  parents(f: Field) {
    const all = this.form().fields;
    return all
      .slice(0, all.indexOf(f))
      .filter((x) => ["select", "radio"].includes(x.kind));
  }
  matches(f: Field) {
    const p = this.parents(f).find((x) => x.id === f.source);
    return p ? options(p) : [];
  }
  change(update: Partial<Schema>) {
    this.past = [...this.past.slice(-49), this.form()];
    this.future = [];
    this.apply({ ...this.form(), ...update, published: false });
  }
  apply(s: Schema) {
    this.form.set(s);
    this.status.set("Saving…");
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), 700);
  }
  undo(from: Schema[], to: Schema[]) {
    const s = from.pop();
    if (s) {
      to.push(this.form());
      this.apply(s);
    }
  }
  save() {
    clearTimeout(this.timer);
    const ok = this.db.save(this.form());
    this.status.set(ok ? "Saved locally" : "Save failed");
    return ok;
  }
  ngOnDestroy() {
    if (this.status() === "Saving…") this.save();
  }
  add(kind: Kind, index = this.form().fields.length, item = field(kind)) {
    const fields = [...this.form().fields];
    fields.splice(index, 0, item);
    this.change({ fields });
    this.selected.set(item.id);
  }
  copy(f: Field) {
    this.add(f.kind, this.form().fields.indexOf(f) + 1, { ...f, id: uid() });
  }
  patch(f: Field, update: Partial<Field>) {
    this.change({
      fields: this.form().fields.map((x) =>
        x === f ? { ...f, ...update } : x,
      ),
    });
  }
  remove(f: Field) {
    if (this.form().fields.some((x) => x.source === f.id))
      return alert("Remove conditions that depend on this field first.");
    this.change({ fields: this.form().fields.filter((x) => x !== f) });
    this.selected.set("");
  }
  drop(event: CdkDragDrop<unknown>) {
    if (event.previousContainer !== event.container)
      return this.add(event.item.data, event.currentIndex);
    const fields = [...this.form().fields];
    moveItemInArray(fields, event.previousIndex, event.currentIndex);
    const seen = new Set<string>();
    for (const f of fields) {
      if (f.source && !seen.has(f.source))
        return alert("Keep dependent fields below their parent.");
      seen.add(f.id);
    }
    this.change({ fields });
  }
  open(publish = false) {
    const error = validate(this.form());
    if (error) return alert(error);
    if (publish) this.form.update((s) => ({ ...s, published: true }));
    if (this.save())
      this.router.navigate([publish ? "/form" : "/preview", this.form().id]);
  }
  export() {
    const error = validate(this.form());
    if (error) return alert(error);
    download("schema.json", JSON.stringify(this.form(), null, 2));
  }
}
