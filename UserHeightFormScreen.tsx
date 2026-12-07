import React, { useState } from 'react';
import {
  Alert,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useUser } from './src/contexts/UserContext';
import { sendApi } from './src/query/queryClient';

const UserHeightFormScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { user, setUser } = useUser();
  
  const defaultHeight =
    user?.user_height?.height != null
      ? user.user_height.height
      : 165;

  const [error, setError] = useState('');
  const [value, setValue] = useState(() => String(defaultHeight));

const increase = () =>
  setValue(prev => {
    const num = parseFloat(prev || '0');
    return String(num + 1);
  });

const decrease = () =>
  setValue(prev => {
    const num = parseFloat(prev || '0');
    return String(Math.max(0, num - 1));
  });



const handleChange = (text: string) => {
  let formatted = text.replace(/[^0-9.]/g, '');

  const parts = formatted.split('.');
  if (parts.length > 2) {
    setError('잘못된 숫자 형식');
    setValue(formatted);
    return;
  }

  if (parts[1]?.length > 1) {
    setError('소수점은 한 자리까지만 입력하세요');
    setValue(formatted);
    return;
  }

  const num = parseFloat(formatted);
  if (!isNaN(num)) {
    if (num < 50 || num > 250) {
      setError('50 이상 250 이하의 숫자를 입력하세요');
    } else {
      setError('');
    }
  } else {
    setError('');
  }

  setValue(formatted);
};


const handleSubmit = async () => {
  const height = parseFloat(value);

  if (isNaN(height)) {
    setError('키(신장)를 입력하세요');
    return;
  }

    if (height < 50 || height > 250) {
      setError('50 이상 250 이하의 숫자를 입력하세요');
    return;
  }

   console.log('SUBMIT CLICKED'); 
  try {
    const { queued } = await sendApi({
      url: '/user_heights',
      body: { height },
      invalidate: ['/user', '/user_weights'],
    });

    if (queued) {
      // 오프라인: 화면에 먼저 반영, 연결되면 서버 전송 후 갱신
      setUser({ ...user, user_height: { ...(user?.user_height ?? {}), height } });
      // 확인 후 뒤로 (바로 이동하면 Android 에서 알림창이 닫힘)
      Alert.alert(t('common.offline_title'), t('common.offline_queued'), [
        { text: t('common.confirm'), onPress: () => navigation.goBack() },
      ]);
      return;
    }

    navigation.goBack();
  } catch (e) {
    console.error(e);
    Alert.alert(t('common.error'), t('common.tryAgain'));
  }
};

  return (
    <ScrollView style={styles.container}>
      <View style={styles.formContainer}>
        <Text style={styles.label}>{t('user_height.height')}</Text>
<View style={styles.inputContainer}>
  <TouchableOpacity style={styles.button} onPress={decrease}>
    <Text style={styles.buttonText}>−</Text>
  </TouchableOpacity>

  <TextInput
    style={[
      styles.input,
      error ? styles.inputError : null,
    ]}
    keyboardType="numeric"
    value={value}
    onChangeText={handleChange}
  />

  <TouchableOpacity style={styles.button} onPress={increase}>
    <Text style={styles.buttonText}>＋</Text>
  </TouchableOpacity>
</View>

{error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>{t('common.submit')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  formContainer: {
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  input: {
    borderColor: 'gray',
    borderWidth: 1,
    padding: 12,
    borderRadius: 8,
  },
  inputError: {
    borderColor: 'red',
  },
  errorText: {
    color: 'red',
    marginTop: 8,
  },
  submitButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    width: 80,
    fontSize: 18,
    textAlign: 'center',
    borderRadius: 5,
  },
  button: {
    padding: 10,
    backgroundColor: '#eee',
    borderRadius: 5,
  },
  buttonText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});

export default UserHeightFormScreen;