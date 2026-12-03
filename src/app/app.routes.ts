import { Routes } from '@angular/router';
import { AuthLayout } from './layouts/auth-layout/auth-layout';
import { LoginScreen } from './screens/login-screen/login-screen';
import { RegistroScreen } from './screens/registro-screen/registro-screen';
import { MenuScreen } from './screens/menu-screen/menu-screen';
import { EstMatScreen} from './screens/est-mat-screen/est-mat-screen';
import { PrograConceptosScreen } from './screens/progra-conceptos-screen/progra-conceptos-screen';
import { PerfilModal } from './modals/perfil-modal/perfil-modal';
import { SintaxisModal } from './modals/sintaxis-modal/sintaxis-modal';
import { ComentariosModal } from './modals/comentarios-modal/comentarios-modal';
import { DiccionarioModal } from './modals/diccionario-modal/diccionario-modal';
import { EncuestaModal } from './modals/encuesta-modal/encuesta-modal';
import { RetoUnoScreen} from './screens/reto-uno-screen/reto-uno-screen';
import { RetoDosScreen} from './screens/reto-dos-screen/reto-dos-screen';
import { RetoTresScreen} from './screens/reto-tres-screen/reto-tres-screen';
import { RetoCuatroScreen} from './screens/reto-cuatro-screen/reto-cuatro-screen';
import { RetoCincoScreen} from './screens/reto-cinco-screen/reto-cinco-screen';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { missionGuard } from './core/progress/mission.guard';

export const routes: Routes = [
  {
    path: '',
    component: AuthLayout,
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      { path: 'login', component: LoginScreen, canActivate: [guestGuard] },
      { path: 'registro', component: RegistroScreen, canActivate: [guestGuard] },
      { path: 'menu', component: MenuScreen, canActivate: [authGuard] },
      { path: 'matematicas', component: EstMatScreen, canActivate: [authGuard] },
      { path: 'programacion', component: PrograConceptosScreen, canActivate: [authGuard] }, 
      { path: 'perfil', component: PerfilModal, canActivate: [authGuard] },
      { path: 'sintaxis', component: SintaxisModal, canActivate: [authGuard] },
      { path: 'comentarios', component: ComentariosModal, canActivate: [authGuard] },
      { path: 'diccionario', component: DiccionarioModal, canActivate: [authGuard] },
      { path: 'encuesta', component: EncuestaModal, canActivate: [authGuard] },
      { path: 'reto-uno', component: RetoUnoScreen, canActivate: [authGuard] },
      { path: 'reto-dos', component: RetoDosScreen, canActivate: [authGuard, missionGuard(2)] },
      { path: 'reto-tres', component: RetoTresScreen, canActivate: [authGuard, missionGuard(3)] },
      { path: 'reto-cuatro', component: RetoCuatroScreen, canActivate: [authGuard, missionGuard(4)] },
      { path: 'reto-cinco', component: RetoCincoScreen, canActivate: [authGuard, missionGuard(5)] }
    ]
  },
  { path: '**', redirectTo: 'login' }
];