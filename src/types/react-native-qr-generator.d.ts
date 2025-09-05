declare module 'react-native-qr-generator' {
  type QRErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

  export interface GenerateOptions {
    value: string;
    height?: number;
    width?: number;
    correctionLevel?: QRErrorCorrectionLevel;
  }

  export interface QRCodeModule {
    generate(options: GenerateOptions): Promise<any>;
  }

  const QRCode: QRCodeModule;
  export default QRCode;
}


