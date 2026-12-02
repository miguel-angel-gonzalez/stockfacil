import { IsNotEmpty, IsString } from 'class-validator';
import { obligatorio, texto } from './comunes';

export class InicioSesionDto {
  @IsString(texto('usuario')) @IsNotEmpty(obligatorio('usuario'))
  usuario: string;

  @IsString(texto('contraseña')) @IsNotEmpty(obligatorio('contraseña'))
  contrasena: string;
}
