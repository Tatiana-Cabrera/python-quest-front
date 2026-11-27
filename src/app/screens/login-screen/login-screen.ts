import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login-screen.html',
  styleUrl: './login-screen.scss'
})
export class LoginScreen {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  errorMessage = '';
  showPassword = false;
  usernameCharWarning = false;
  passwordCharWarning = false;

  private readonly usernameAllowedRegex = /^[a-zA-Z0-9_]+$/;
  private readonly passwordAllowedRegex = /^[a-zA-Z0-9!@#$%^&*._-]+$/;

  loginForm = this.fb.nonNullable.group({
    username: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(20),
        Validators.pattern(this.usernameAllowedRegex)
      ]
    ],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(4),
        Validators.maxLength(24),
        Validators.pattern(this.passwordAllowedRegex)
      ]
    ]
  });

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onUsernameInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cleaned = input.value.replace(/[^a-zA-Z0-9_]/g, '');
    if (cleaned !== input.value) {
      this.usernameCharWarning = true;
      input.value = cleaned;
      this.loginForm.controls.username.setValue(cleaned);
    } else {
      this.usernameCharWarning = false;
    }
  }

  onPasswordInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cleaned = input.value.replace(/[^a-zA-Z0-9!@#$%^&*._-]/g, '');
    if (cleaned !== input.value) {
      this.passwordCharWarning = true;
      input.value = cleaned;
      this.loginForm.controls.password.setValue(cleaned);
    } else {
      this.passwordCharWarning = false;
    }
  }

  onSubmit(): void {
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.errorMessage = 'Revisa los campos marcados antes de iniciar sesión.';
      return;
    }

    const { username, password } = this.loginForm.getRawValue();
    console.log('Iniciando sesión con:', { username, password });

    // Aquí conectarás tu servicio de autenticación.
    this.router.navigate(['/menu']);
  }
}
