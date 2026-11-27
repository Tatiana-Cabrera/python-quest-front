import { Routes } from '@angular/router';
import { AuthLayout } from './layouts/auth-layout/auth-layout';
import { LoginScreen } from './screens/login-screen/login-screen';
import { RegistroScreen } from './screens/registro-screen/registro-screen';
import { MenuScreen } from './screens/menu-screen/menu-screen';
import { EstMatScreen} from './screens/est-mat-screen/est-mat-screen';
import { PrograConceptosScreen } from './screens/progra-conceptos-screen/progra-conceptos-screen';
import { RetoUnoScreen} from './screens/reto-uno-screen/reto-uno-screen';
import { PerfilModal } from './modals/perfil-modal/perfil-modal';
import { SintaxisModal } from './modals/sintaxis-modal/sintaxis-modal';
import { ComentariosModal } from './modals/comentarios-modal/comentarios-modal';
import { DiccionarioModal } from './modals/diccionario-modal/diccionario-modal';

export const routes: Routes = [
  {
    path: '',
    component: AuthLayout,
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      { path: 'login', component: LoginScreen },
      { path: 'registro', component: RegistroScreen },
      { path: 'menu', component: MenuScreen },
      { path: 'matematicas', component: EstMatScreen },
      { path: 'programacion', component: PrograConceptosScreen }, 
      { path: 'perfil', component: PerfilModal },
      { path: 'sintaxis', component: SintaxisModal },
      { path: 'comentarios', component: ComentariosModal },
      { path: 'diccionario', component: DiccionarioModal },
      { path: 'reto-uno', component: RetoUnoScreen }
    ]
  },
  { path: '**', redirectTo: 'login' }
];