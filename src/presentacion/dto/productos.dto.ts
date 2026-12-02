import { Transform } from 'class-transformer';
import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import { booleano, numero, texto } from './comunes';

/**
 * Datos del formulario de producto. El DTO valida los tipos; las reglas de negocio
 * (campos obligatorios, precio mayor o igual al costo, códigos únicos) las aplica el dominio.
 */
export class ProductoDto {
  @IsString(texto('código interno')) codigo: string;
  @IsString(texto('código de barras')) codigoBarras: string;
  @IsString(texto('nombre')) nombre: string;
  @IsString(texto('categoría')) categoria: string;
  @IsString(texto('unidad')) unidad: string;
  @IsNumber({}, numero('costo')) costo: number;
  @IsNumber({}, numero('precio de venta')) precio: number;
  @IsNumber({}, numero('stock mínimo')) stockMinimo: number;
  @IsOptional() @IsString(texto('ubicación')) ubicacion?: string;
  @IsOptional() @IsString(texto('proveedor')) proveedorId?: string;
  @IsOptional() @IsBoolean(booleano('activo')) activo?: boolean;
  @IsOptional() @IsNumber({}, numero('existencia inicial en local')) existenciaInicialLocal?: number;
  @IsOptional() @IsNumber({}, numero('existencia inicial en bodega')) existenciaInicialBodega?: number;
}

/** Filtros del listado: ?q=texto&categoria=Pinturas&soloActivos=true */
export class FiltroProductosDto {
  @IsOptional() @IsString(texto('búsqueda')) q?: string;
  @IsOptional() @IsString(texto('categoría')) categoria?: string;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true' || value === '1')
  @IsBoolean(booleano('soloActivos'))
  soloActivos?: boolean;
}
