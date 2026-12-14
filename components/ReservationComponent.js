import React, { Component } from 'react';
import { Platform, StyleSheet, View, ScrollView, Text, Switch, Button, Alert, Linking } from 'react-native';
import { Icon } from 'react-native-elements';
import { Picker } from '@react-native-picker/picker';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { format } from 'date-fns';
import * as Animatable from 'react-native-animatable';
import * as Notifications from 'expo-notifications';
import * as Calendar from 'expo-calendar/legacy';

const RESERVATION_CHANNEL_ID = 'reservation-channel';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      priority: Notifications.AndroidNotificationPriority.MAX
    })
  });
}

class Reservation extends Component {
  constructor(props) {
    super(props);
    this.state = {
      guests: '1',
      smoking: false,
      date: new Date(),
      showDatePicker: false
    };
  }

  async componentDidMount() {
    await this.setupAndroidNotificationChannel();
  }

  async setupAndroidNotificationChannel() {
    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync(RESERVATION_CHANNEL_ID, {
          name: 'Reservation Notifications',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          enableVibrate: true,
          enableLights: true,
          lightColor: '#7cc',
          lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC
        });
      } catch (error) {
        console.warn('Notification channel setup error:', error);
      }
    }
  }

  render() {
    return (
      <ScrollView>
        <Animatable.View animation="zoomIn" duration={2000}>
          <View style={styles.formRow}>
            <Text style={styles.formLabel}>Number of Guests</Text>
            <Picker
              style={styles.formItem}
              itemStyle={Platform.OS === 'ios' ? { color: '#000' } : null} // iOS wheel
              selectedValue={this.state.guests}
              onValueChange={(value) => this.setState({ guests: value })}
            >
              <Picker.Item label='1' value='1' />
              <Picker.Item label='2' value='2' />
              <Picker.Item label='3' value='3' />
              <Picker.Item label='4' value='4' />
              <Picker.Item label='5' value='5' />
              <Picker.Item label='6' value='6' />
            </Picker>
          </View>

          <View style={styles.formRow}>
            <Text style={styles.formLabel}>Smoking/No-Smoking?</Text>
            <Switch
              style={styles.formItem}
              value={this.state.smoking}
              onValueChange={(value) => this.setState({ smoking: value })}
            />
          </View>

          <View style={styles.formRow}>
            <Text style={styles.formLabel}>Date and Time</Text>
            <Icon
              name='schedule'
              size={36}
              onPress={() => this.setState({ showDatePicker: true })}
            />
            <Text
              style={{ marginLeft: 10 }}
              onPress={() => this.setState({ showDatePicker: true })}
            >
              {this.state.date instanceof Date
                ? format(this.state.date, 'dd/MM/yyyy --- HH:mm')
                : String(this.state.date)}
            </Text>
            <DateTimePickerModal
              mode='datetime'
              themeVariant='light'
              isDarkModeEnabled={false}
              date={this.state.date instanceof Date ? this.state.date : new Date()}
              isVisible={this.state.showDatePicker}
              onConfirm={(date) => this.setState({ date: date, showDatePicker: false })}
              onCancel={() => this.setState({ showDatePicker: false })}
            />
          </View>

          <View style={styles.formRow}>
            <Button
              title='Reserve'
              color='#7cc'
              onPress={() => this.handleReservation()}
            />
          </View>
        </Animatable.View>
      </ScrollView>
    );
  }

  handleReservation() {
    const selectedDate = this.state.date;
    const formattedIsoDate = selectedDate instanceof Date
      ? selectedDate.toISOString()
      : String(selectedDate);

    Alert.alert(
      'Your Reservation OK?',
      'Number of Guests: ' + this.state.guests +
      '\nSmoking? ' + this.state.smoking +
      '\nDate and Time: ' + formattedIsoDate,
      [
        {
          text: 'Cancel',
          onPress: () => this.resetForm()
        },
        {
          text: 'OK',
          onPress: () => {
            this.addReservationToCalendar(this.state.date);
            this.presentLocalNotification(this.state.date);
            this.resetForm();
          }
        }
      ],
      { cancelable: false }
    );
  }

  isPermissionGranted(settings) {
    if (!settings) return false;
    if (Platform.OS === 'android') {
      return settings.status === 'granted';
    }
    return (
      settings.granted ||
      settings.status === 'granted' ||
      settings.ios?.status === Notifications.IosAuthorizationStatus?.PROVISIONAL
    );
  }

  async presentLocalNotification(date) {
    if (Platform.OS === 'web') return;

    try {
      let settings = await Notifications.getPermissionsAsync();
      if (settings?.status !== 'granted') {
        settings = await Notifications.requestPermissionsAsync({
          ios: {
            allowAlert: true,
            allowBadge: true,
            allowSound: true
          }
        });
      }

      if (!this.isPermissionGranted(settings)) {
        Alert.alert(
          'Notification Permission Required',
          'Please enable notifications for Expo Go in your phone settings to see reservation alerts.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() }
          ]
        );
        return;
      }

      await this.setupAndroidNotificationChannel();

      const content = {
        title: 'Your Reservation',
        body: 'Reservation for ' + date + ' requested',
        sound: true,
        vibrate: [0, 250, 250, 250],
        priority: Notifications.AndroidNotificationPriority.MAX
      };

      try {
        await Notifications.scheduleNotificationAsync({
          content,
          trigger: Platform.OS === 'android' ? { channelId: RESERVATION_CHANNEL_ID } : null
        });
      } catch (channelTriggerError) {
        await Notifications.scheduleNotificationAsync({
          content,
          trigger: null
        });
      }
    } catch (error) {
      Alert.alert('Notification Error', error?.message || String(error));
    }
  }

  async addReservationToCalendar(date) {
    if (Platform.OS === 'web') return;

    try {
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status === 'granted') {
        const defaultCalendarSource =
          Platform.OS === 'ios'
            ? (await Calendar.getDefaultCalendarAsync()).source
            : { isLocalAccount: true, name: 'Expo Calendar' };
        const newCalendarID = await Calendar.createCalendarAsync({
          title: 'Expo Calendar',
          color: 'blue',
          entityType: Calendar.EntityTypes.EVENT,
          sourceId: defaultCalendarSource.id,
          source: defaultCalendarSource,
          name: 'internalCalendarName',
          ownerAccount: 'personal',
          accessLevel: Calendar.CalendarAccessLevel.OWNER,
        });
        const eventId = await Calendar.createEventAsync(newCalendarID, {
          title: 'Confusion Table Reservation',
          startDate: date,
          endDate: new Date(date.getTime() + 2 * 60 * 60 * 1000),
          timeZone: 'Asia/Hong_Kong',
          location: '121, Clear Water Bay Road, Clear Water Bay, Kowloon, Hong Kong'
        });
        alert('Your new event ID is: ' + eventId);
      }
    } catch (error) {
      Alert.alert('Calendar Error', error?.message || String(error));
    }
  }

  resetForm() {
    this.setState({
      guests: '1',
      smoking: false,
      date: new Date(),
      showDatePicker: false
    });
  }
}

export default Reservation;

const styles = StyleSheet.create({
  formRow: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    flexDirection: 'row',
    margin: 20
  },
  formLabel: {
    fontSize: 18,
    flex: 2
  },
  formItem: {
    flex: 1
  }
});
