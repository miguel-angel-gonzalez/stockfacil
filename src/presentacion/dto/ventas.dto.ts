import { Type } from 'class-transformer';
import { IsArray, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';
import { numero, texto } from './comunes';

export class LineaVentaDto {
  @IsString(texto('producto')) productoId: string;
  @IsNumber({}, numero('cantidad')) cantidad: number;
}

export class VentaDto {
  @IsArray({ message: 'Agregue al menos un producto a la venta.' })
  @ValidateNested({ each: true })
  @Type(() => LineaVentaDto)
  lineas: LineaVentaDto[];

  @IsString(texto('medio de pago')) medioPago: string;
  @IsOptional() @IsNumber({}, numero('efectivo recibido')) recibido?: number;
  @IsOptional() @IsString(texto('cliente')) cliente?: string;
}
