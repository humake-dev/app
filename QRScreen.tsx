import React from 'react';
import { useState, useEffect } from 'react';
import { View, StyleSheet, Platform} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useUser } from './src/contexts/UserContext';
import DeviceBrightness from '@adrianso/react-native-device-brightness';

const QRScreen = () => {
    const userContext = useUser();
    const user = userContext?.user;
    
    const [brightness, setBrightness] = useState();

    useEffect(() => {
      if(Platform.OS == 'ios') {
        DeviceBrightness.getBrightnessLevel().then((luminous) =>  {
          setBrightness(luminous);
        });
      } else {
        DeviceBrightness.getSystemBrightnessLevel().then((luminous) =>  {
          setBrightness(luminous);
        });
      }
  }, [brightness]);
  

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Render the barcode using the user's access card number */}
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <QRCode
        value={user.access_card.card_no} 
        size={200}
        color="#000000"
        backgroundColor="#FFFFFF"
      />
    </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#333',
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
});

export default QRScreen;