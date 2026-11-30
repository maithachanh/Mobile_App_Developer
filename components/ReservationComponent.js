import React, { Component } from 'react';
import { Platform, StyleSheet, View, ScrollView, Text, Switch, Button, Alert } from 'react-native';
import { Icon } from 'react-native-elements';
import { Picker } from '@react-native-picker/picker';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { format } from 'date-fns';
import * as Animatable from 'react-native-animatable';

class Reservation extends Component {
  constructor(props) {
    super(props);
    this.state = {
      guests: 1,
      smoking: false,
      date: new Date(),
      showDatePicker: false
    };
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
            <Text style={styles.formLabel}>Smoking/Non-Smoking?</Text>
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
              style={styles.dateText}
              onPress={() => this.setState({ showDatePicker: true })}
            >
              {this.state.date instanceof Date
                ? format(this.state.date, "yyyy-MM-dd'T'HH:mm:ssXXX")
                : this.state.date}
            </Text>
            <DateTimePickerModal
              mode='datetime'
              themeVariant='light'
              isDarkModeEnabled={false}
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
    const formattedDate = this.state.date instanceof Date
      ? format(this.state.date, "yyyy-MM-dd'T'HH:mm:ssXXX")
      : this.state.date;

    Alert.alert(
      'Your Reservation OK?',
      'Number of Guests: ' + this.state.guests +
      '\nSmoking? ' + this.state.smoking +
      '\nDate and Time: ' + formattedDate,
      [
        {
          text: 'Cancel',
          onPress: () => this.resetForm(),
          style: 'cancel'
        },
        {
          text: 'OK',
          onPress: () => this.resetForm()
        }
      ],
      { cancelable: false }
    );
  }

  resetForm() {
    this.setState({
      guests: 1,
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
  },
  dateText: {
    flex: 2,
    marginLeft: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4
  }
});
