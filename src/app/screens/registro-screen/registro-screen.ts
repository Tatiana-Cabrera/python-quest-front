import { ChangeDetectorRef, Component, HostListener, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AVATARS } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro-screen.html',
  styleUrl: './registro-screen.scss'
})
export class RegistroScreen {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);
  private submitting = false;

  showPassword = false;
  showConfirmPassword = false;
  usernameCharWarning = false;
  passwordCharWarning = false;
  confirmCharWarning = false;

  showErrorModal = false;
  modalErrors: string[] = [];

  private readonly usernameAllowedRegex = /^[a-zA-Z0-9_]+$/;
  private readonly passwordAllowedRegex = /^[a-zA-Z0-9!@#$%^&*._-]+$/;

  avatars = AVATARS;

  registroForm = this.fb.nonNullable.group(
    {
      avatarId: ['bot', Validators.required],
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
          Validators.minLength(6),
          Validators.maxLength(24),
          Validators.pattern(this.passwordAllowedRegex)
        ]
      ],
      confirmPassword: [
        '',
        [
          Validators.required,
          Validators.maxLength(24),
          Validators.pattern(this.passwordAllowedRegex)
        ]
      ]
    },
    { validators: this.passwordMatchValidator }
  );

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.showErrorModal) {
      this.closeErrorModal();
    }
  }

  selectAvatar(id: string): void {
    this.registroForm.patchValue({ avatarId: id });
  }

  togglePasswordVisibility(field: 'password' | 'confirm'): void {
    if (field === 'password') {
      this.showPassword = !this.showPassword;
    } else {
      this.showConfirmPassword = !this.showConfirmPassword;
    }
  }

  onUsernameInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cleaned = input.value.replace(/[^a-zA-Z0-9_]/g, '');
    if (cleaned !== input.value) {
      this.usernameCharWarning = true;
      input.value = cleaned;
      this.registroForm.controls.username.setValue(cleaned);
    } else {
      this.usernameCharWarning = false;
    }
  }

  onPasswordInput(event: Event, field: 'password' | 'confirmPassword'): void {
    const input = event.target as HTMLInputElement;
    const cleaned = input.value.replace(/[^a-zA-Z0-9!@#$%^&*._-]/g, '');
    const hadInvalid = cleaned !== input.value;
    if (field === 'password') {
      this.passwordCharWarning = hadInvalid;
    } else {
      this.confirmCharWarning = hadInvalid;
    }
    if (hadInvalid) {
      input.value = cleaned;
      this.registroForm.controls[field].setValue(cleaned);
    }
  }

  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const pass = control.get('password')?.value;
    const confirm = control.get('confirmPassword')?.value;
    return pass && confirm && pass !== confirm ? { passwordMismatch: true } : null;
  }

  private collectFormErrors(): string[] {
    const errors: string[] = [];
    const usernameCtrl = this.registroForm.controls.username;
    const passwordCtrl = this.registroForm.controls.password;
    const confirmCtrl = this.registroForm.controls.confirmPassword;

    if (usernameCtrl.hasError('required')) {
      errors.push('Nombre de aventurero: este campo es obligatorio.');
    } else if (usernameCtrl.hasError('minlength')) {
      errors.push('Nombre de aventurero: debe tener al menos 3 caracteres.');
    } else if (usernameCtrl.hasError('pattern')) {
      errors.push('Nombre de aventurero: solo se permiten letras (A-Z), números (0-9) y guion bajo (_).');
    }

    if (passwordCtrl.hasError('required')) {
      errors.push('Clave de acceso: este campo es obligatorio.');
    } else if (passwordCtrl.hasError('minlength')) {
      errors.push('Clave de acceso: debe tener al menos 6 caracteres.');
    } else if (passwordCtrl.hasError('pattern')) {
      errors.push('Clave de acceso: solo se permiten letras, números y los símbolos !@#$%^&*._- sin espacios.');
    }

    if (confirmCtrl.hasError('required')) {
      errors.push('Confirmar clave de acceso: debes repetir tu clave.');
    } else if (this.registroForm.hasError('passwordMismatch')) {
      errors.push('Confirmar clave de acceso: las claves no coinciden.');
    }

    return errors;
  }

  closeErrorModal(): void {
    this.showErrorModal = false;
  }

  async onSubmit(): Promise<void> {
    if (this.registroForm.invalid) {
      this.registroForm.markAllAsTouched();
      this.modalErrors = this.collectFormErrors();
      this.showErrorModal = true;
      // Se mantiene en /registro para que el usuario corrija los errores
      return;
    }
    if (this.submitting) return;

    this.submitting = true;
    const { username, password, avatarId } = this.registroForm.getRawValue();
    const result = await this.auth.register({ username, password, avatarId });
    this.submitting = false;

    if (result.ok) {
      // La cuenta queda con sesión iniciada: se entra directo al mapa (un paso menos)
      this.router.navigate(['/menu']);
    } else {
      this.modalErrors = [result.error];
      this.showErrorModal = true;
      this.cdr.markForCheck();
    }
  }
}
