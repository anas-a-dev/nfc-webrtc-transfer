// Override autolinking for react-native-qr-generator (fix wrong package name)
module.exports = {
  dependencies: {
    'react-native-qr-generator': {
      platforms: {
        android: {
          packageImportPath: 'import com.zapper.QRCodePackage;',
          packageInstance: 'new QRCodePackage()',
        },
      },
    },
  },
};


