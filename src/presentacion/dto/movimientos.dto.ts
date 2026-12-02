import { IsNumber, IsOptional, IsString } from 'class-validator';
import { numero, texto } from './comunes';

export class CompraDto {
  @IsString(texto('producto')) productoId: string;
  @IsNumber({}, numero('cantidad')) cantidad: number;
  @IsString(texto('proveedor')) proveedorId: string;
  @IsOptional() @IsNumber({}, numero('costo unitario')) costoUnitario?: number;
  @IsOptional() @IsString(texto('ubicación')) ubicacion?: string;
  @IsOptional() @IsString(texto('factura')) referencia?: string;
}

export class TrasladoDto {
  @IsString(texto('producto')) productoId: string;
  @IsNumber({}, numero('cantidad')) cantidad: number;
  @IsString(texto('desde')) desde: string;
  @IsString(texto('hacia')) hacia: string;
  @IsOptional() @IsString(texto('observación')) nota?: string;
}

export class AjusteDto {
  @IsString(texto('producto')) productoId: string;
  @IsString(texto('ubicación')) ubicacion: string;
  @IsNumber({}, numero('cantidad contada')) contado: number;
  /** El motivo es obligatorio; lo exige el dominio con su propio mensaje. */
  @IsOptional() @IsString(texto('motivo')) nota: string;
}

export class DevolucionDto {
  @IsString(texto('producto')) productoId: string;
  @IsNumber({}, numero('cantidad')) cantidad: number;
  @IsOptional() @IsString(texto('ubicación')) ubicacion?: string;
  @IsOptional() @IsString(texto('comprobante')) referencia?: string;
  @IsOptional() @IsString(texto('motivo')) nota?: string;
}
