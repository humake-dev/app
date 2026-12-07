import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, Text, FlatList, TouchableOpacity,ActivityIndicator, Alert} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { useApiQuery } from './src/query/hooks';
import { formatSelectedDate } from './src/utils/helper';

const AttendanceScreen = ({ navigation }) => {
  const { t, i18n } = useTranslation();

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = String(now.getMonth() + 1)

  const [selectedDate, setSelectedDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  // 월별 출석 (횟수 + 달력 표시)
  const monthQuery = useApiQuery(`/entrances?month=${selectedMonth}&year=${selectedYear}`);
  const attendanceCount = monthQuery.data?.total ?? 0;

  const markedDates = useMemo(() => {
    const marks = {};
    (monthQuery.data?.entrance_list ?? []).forEach(item => {
      if (item.in_time) {
        marks[item.in_time.split('T')[0]] = { marked: true, dotColor: '#FF69B4' };
      }
    });
    return marks;
  }, [monthQuery.data]);

  // 선택한 날짜의 출석 목록
  const [selYear, selMonth, selDay] = selectedDate ? selectedDate.split('-').map(Number) : [];
  const dayQuery = useApiQuery(
    selectedDate ? `/entrances?month=${selMonth}&year=${selYear}&day=${selDay}` : null,
  );
  const attendances = useMemo(
    () =>
      (dayQuery.data?.entrance_list ?? []).map(item => ({
        id: item.id.toString(),
        in_time: item.in_time, // 원본 문자열
      })),
    [dayQuery.data],
  );
  const loading = !selectedDate || dayQuery.isLoading;

  useEffect(() => {
    if (dayQuery.isError && !dayQuery.data) {
      Alert.alert(t('errors.error'), t('errors.fetchAttendancesFailed'));
    }
  }, [dayQuery.isError, dayQuery.data, t]);
  const [currentMonthName, setCurrentMonthName] = useState('');

  useEffect(() => {
    if (!i18n.isInitialized) return;

    const lang = i18n.language; // 현재 언어
    LocaleConfig.locales[lang] = {
      monthNames: t('calendar.monthNames', { returnObjects: true }),
      monthNamesShort: t('calendar.monthNamesShort', { returnObjects: true }),
      dayNames: t('calendar.dayNames', { returnObjects: true }),
      dayNamesShort: t('calendar.dayNamesShort', { returnObjects: true }),
      today: t('calendar.today'),
    };

    LocaleConfig.defaultLocale = lang; 
  }, [i18n.language, i18n.isInitialized]);
  
useEffect(() => {
  if (!i18n.isInitialized) return;
   const monthNames = t('calendar.monthNames', { returnObjects: true });
   const currentMonthName = setCurrentMonthName(monthNames[selectedMonth-1]);

}, [i18n.isInitialized, selectedMonth, selectedYear]);

useEffect(() => {
  const today = new Date();
  const todayString = new Date().toLocaleDateString('en-CA'); // ✅ 로컬 YYYY-MM-DD

  setSelectedDate(todayString);
}, []);

  const today = new Date();

  const formatDate = (date: Date) =>
  date.toISOString().split('T')[0];

  const getDisabledFutureDates = (fromDate, days) => {
    const disabled = {};
    for (let i = 1; i <= days; i++) {
      const future = new Date(fromDate);
      future.setDate(future.getDate() + i);
      disabled[formatDate(future)] = {
        disabled: true,
        disableTouchEvent: true,
      };
    }
    return disabled;
  };


  const disabledFutureDates = getDisabledFutureDates(today, 0);









  const onDayPress = (day) => {
  const todayStr = new Date().toLocaleDateString('en-CA');

  if (day.dateString > todayStr) {
    return; // ⛔ 여기서 완전히 종료
  }


    setSelectedDate(day.dateString);
  };

const renderAttendanceItem = ({ item }) => {
  return (
    <View style={styles.attendanceItem}>
      <Text style={styles.attendanceTime}>{item.in_time}</Text>
    </View>
  );
};

  return (
    <View style={styles.container}>
      <View style={styles.statsContainer}>
        <View style={styles.statsItem}>
          <Text style={styles.statsLabel}>{currentMonthName} {t('attendance.count')}  <View style={styles.attendanceCircle} /></Text>         
          <Text style={styles.statsValue}>{attendanceCount} {t('common.times')}</Text>
        </View>
      </View>
      <Calendar 
        onDayPress={onDayPress}
        markedDates={markedDates} 
        maxDate={formatDate(today)}
        onVisibleMonthsChange={(months) => {

    setSelectedMonth(months[0].month);
    setSelectedYear(months[0].year);
  }}
        monthFormat={t('calendar.monthFormat')}
        enableSwipeMonths={true}
        firstDay={0}
        hideExtraDays={true}
        theme={{
            monthTextColor: '#000', // 여기!
            selectedDayTextColor: 'white',
            selectedDayBackgroundColor: '#007AFF',
            arrowColor: '#007AFF',
            // 기본 요일 색상 (평일용)
            textSectionTitleColor: '#000',
            textDisabledColor: '#C7C7CD', // 흐리게 보여질 색상
          }}
dayComponent={({ date, state }) => {
          const todayStr = new Date().toLocaleDateString('en-CA');
          const isTodayOrPast = date.dateString <= todayStr;
  const dayOfWeek = new Date(date.dateString).getDay();

  let textColor = '#000';
  if (dayOfWeek === 0) textColor = '#FF3B30';
  else if (dayOfWeek === 6) textColor = '#007AFF';
  if (!isTodayOrPast) textColor = '#C7C7CD';

  const isSelected = date.dateString === selectedDate;
  const isMarked = markedDates[date.dateString]?.marked;

  return (
    <TouchableOpacity
      onPress={() => 
        onDayPress(date)}
      style={{
        backgroundColor: isSelected ? '#007AFF' : 'transparent',
        borderRadius: 20,
        padding: 8,
        alignItems: 'center',
      }}
    >
      <Text
        style={{
          color: isSelected ? '#fff' : textColor,
          fontWeight: isSelected ? 'bold' : 'normal',
        }}
      >
        {date.day}
      </Text>
      {isMarked && (
        <View
          style={{
            width: 7,
            height: 7,
            borderRadius: 3.5,
            backgroundColor: markedDates[date.dateString].dotColor || '#FF69B4',
            marginTop: 2,
          }}
        />
      )}
    </TouchableOpacity>
  );
}}
        />

              
              <View style={styles.scheduleHeader}>
                <Text style={styles.scheduleHeaderText}>{t('attendance.title')} ({formatSelectedDate(selectedDate,i18n)})</Text>
              </View>
              
              {loading ? (
                <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />
              ) : (
  <FlatList
    data={attendances}
    renderItem={renderAttendanceItem}
    keyExtractor={(item) => item.id}
    style={styles.scheduleList}
    ListEmptyComponent={() => (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>출석한 시간이 없습니다.</Text>
      </View>
    )}
    ListHeaderComponent={() => (
      <View style={styles.scheduleListHeader}>
        <Text style={styles.scheduleListHeaderText}>시간</Text>
      </View>
    )}
  />
              )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  statsItem: {
    alignItems: 'center',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  statsLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  statsValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  attendanceCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FF69B4',
    alignSelf: 'center',
    marginTop: 8,
  },
  scheduleHeader: {
    padding: 15,
    backgroundColor: '#f4f4f4',
  },
  scheduleHeaderText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  scheduleList: {
    flex: 1,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
  },
  scheduleListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: '#f8f8f8',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  scheduleListHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  scheduleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  scheduleItemText: {
    flex: 1,
    textAlign: 'center',
  },
  statusConfirmed: {
    color: 'green',
  },
  statusPending: {
    color: 'orange',
  },
  statusCompleted: {
    color: 'gray',
  }, 
    attendanceItem: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  attendanceTime: {
    fontSize: 16,
    color: '#000',
  },
});

export default AttendanceScreen;