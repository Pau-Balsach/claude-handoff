import type { ParseResult, Surface } from './schema';

/** Un adaptador de ORIGEN lee datos de una fuente concreta y devuelve el esquema neutral. */
export interface SourceAdapter<TInput> {
  readonly id: string;
  readonly surface: Surface;
  parse(input: TInput): ParseResult | Promise<ParseResult>;
}

/** Un adaptador de DESTINO prepara la continuacion en un proveedor. Solo contrato en el Hito 0-A. */
export interface DestinationDraft {
  prompt: string;
  /** Rutas relativas dentro del paquete ZIP que se deben adjuntar. */
  attachments: string[];
  /** Tipo literal: ningun destino puede enviar nada sin accion explicita del usuario. */
  requiresUserConfirmation: true;
}

export interface DestinationAdapter<TPackage = unknown> {
  readonly id: string;
  readonly provider: string;
  buildDraft(pkg: TPackage): Promise<DestinationDraft>;
}
