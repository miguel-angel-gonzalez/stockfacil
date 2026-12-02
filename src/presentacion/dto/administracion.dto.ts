import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, ValidateIf } from 'class-validator';
import { ROLES } from '../../dominio/constantes';
import { booleano, texto } from './comunes';

export class ProveedorDto {
  @IsString(texto('NIT')) nit: string;
  @IsString(texto('razón social')) nombre: string;
  @IsOptional() @IsString(texto('contacto')) contacto?: string;
  @IsOptional() @IsString(texto('teléfono')) telefono?: string;

  @IsOptional()
  @ValidateIf((o: ProveedorDto) => !!o.correo)
  @IsEmail({}, { message: 'El correo del proveedor no es válido.' })
  correo?: string;
}

export class UsuarioDto {
  @IsString(texto('usuario')) usuario: string;
  @IsString(texto('nombre')) nombre: string;
  @IsIn(Object.keys(ROLES), { message: 'Rol no válido.' }) rol: string;
  @IsOptional() @IsString(texto('contraseña')) contrasena?: string;
  @IsOptional() @IsBoolean(booleano('activo')) activo?: boolean;
}

export class ImportacionDto {
  /** Contenido del archivo CSV (texto UTF-8). */
  @IsString({ message: 'Seleccione un archivo CSV.' }) contenido: string;
}
