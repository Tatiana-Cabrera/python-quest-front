import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

interface AvatarOption {
  id: string;
  name: string;
  icon: string;
}

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro-screen.html',
  styleUrl: './registro-screen.scss'
})
export class RegistroScreen {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  avatars: AvatarOption[] = [
    { id: 'bot', name: 'CiberBot', icon: '🤖' },
    { id: 'mage', name: 'Mago', icon: '🧙‍♂️' },
    { id: 'knight', name: 'Paladín', icon: '🛡️' }
  ];

  registroForm = this.fb.nonNullable.group(
    {
      avatarId: ['bot', Validators.required],
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    },
    { validators: this.passwordMatchValidator }
  );

  selectAvatar(id: string): void {
    this.registroForm.patchValue({ avatarId: id });
  }

  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const pass = control.get('password')?.value;
    const confirm = control.get('confirmPassword')?.value;
    return pass && confirm && pass !== confirm ? { passwordMismatch: true } : null;
  }

  onSubmit(): void {
    if (this.registroForm.invalid) {
      this.registroForm.markAllAsTouched();
      return;
    }

    const nuevoJugador = this.registroForm.getRawValue();
    console.log('Nuevo personaje registrado:', nuevoJugador);

    // Tras registrar, redirige al login o directamente a la aventura
    this.router.navigate(['/login']);
  }
}