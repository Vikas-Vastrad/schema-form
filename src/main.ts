import { Auth } from "./app/auth";
import { Login } from "./app/login";
import { Component, inject, provideAppInitializer } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter, RouterOutlet, withHashLocation } from "@angular/router";
import { provideAnimationsAsync } from "@angular/platform-browser/animations/async";

@Component({
  selector: "app-root",
  imports: [RouterOutlet, Login],
  template: "@if(auth.user()){<router-outlet/>}@else{<app-login/>}",
})
class App {
  auth = inject(Auth);
}
bootstrapApplication(App, {
  providers: [
    provideAnimationsAsync(),
    provideAppInitializer(() => inject(Auth).restore()),
    provideRouter(
      [
        {
          path: "",
          pathMatch: "full",
          loadComponent: () => import("./app/home"),
        },
        { path: "builder/:id", loadComponent: () => import("./app/builder") },
        { path: "preview/:id", loadComponent: () => import("./app/renderer") },
        { path: "form/:id", loadComponent: () => import("./app/renderer") },
        { path: "**", redirectTo: "" },
      ],
      withHashLocation(),
    ),
  ],
});
