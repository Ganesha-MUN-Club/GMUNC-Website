export interface LettersWorkerEnv {
  ADMIN_EMAIL?: string;
  FIREBASE_PROJECT_ID?: string;
  TURNSTILE_SECRET_KEY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_REFRESH_TOKEN?: string;
  GOOGLE_DOC_TEMPLATE_AKTIF?: string;
  GOOGLE_DOC_TEMPLATE_SKPI?: string;
  GOOGLE_DOC_TEMPLATE_IZIN?: string;
  GOOGLE_DRIVE_FOLDER_ID?: string;
  LETTER_ASSET_SECRET?: string;
  GOOGLE_SERVICE_ACCOUNT_JSON?: string;
  PUBLIC_SITE_URL?: string;
}

export type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

export interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
  updateTime?: string;
}

export interface DocsEmbeddedObjectInfo {
  objectId: string;
  title: string;
  description: string;
  widthPt: number;
  heightPt: number;
  leftOffsetPt: number | null;
}

export interface GoogleDocsObjectContainer {
  positionedObjects?: Record<
    string,
    {
      positionedObjectProperties?: {
        positioning?: { leftOffset?: { magnitude?: number } };
        embeddedObject?: {
          title?: string;
          description?: string;
          size?: { width?: { magnitude?: number }; height?: { magnitude?: number } };
        };
      };
    }
  >;
  inlineObjects?: Record<
    string,
    {
      inlineObjectProperties?: {
        embeddedObject?: {
          title?: string;
          description?: string;
          size?: { width?: { magnitude?: number }; height?: { magnitude?: number } };
        };
      };
    }
  >;
  tabs?: Array<{ documentTab?: GoogleDocsObjectContainer }>;
}
