import React, { Component } from 'react';
import { ScrollView, View, Button, Image, Alert, StyleSheet } from 'react-native';
import { Input } from 'react-native-elements';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { baseUrl } from '../shared/baseUrl';

class Register extends Component {
  constructor(props) {
    super(props);
    this.state = {
      imageUrl: baseUrl + '/images/logo.png',
      username: '',
      password: ''
    };
  }

  render() {
    return (
      <ScrollView>
        <View style={styles.container}>
          <View style={styles.imageContainer}>
            <Image
              style={styles.image}
              source={{ uri: this.state.imageUrl }}
            />
            <View style={styles.buttonWrapper}>
              <Button
                title='Camera'
                onPress={() => this.getImageFromCamera()}
              />
            </View>
            <View style={styles.buttonWrapper}>
              <Button
                title='Gallery'
                onPress={() => this.getImageFromGallery()}
              />
            </View>
          </View>
          <Input
            placeholder='Username'
            leftIcon={{ type: 'font-awesome', name: 'user-o' }}
            value={this.state.username}
            onChangeText={(username) => this.setState({ username })}
          />
          <Input
            placeholder='Password'
            leftIcon={{ type: 'font-awesome', name: 'key' }}
            secureTextEntry={true}
            value={this.state.password}
            onChangeText={(password) => this.setState({ password })}
          />
          <View style={styles.formButton}>
            <Button
              title='Register'
              color='#7cc'
              onPress={() => this.handleRegister()}
            />
          </View>
        </View>
      </ScrollView>
    );
  }

  async getImageFromCamera() {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status === 'granted') {
        const capturedImage = await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          aspect: [4, 3]
        });
        if (!capturedImage.canceled && capturedImage.assets && capturedImage.assets.length > 0) {
          await this.processImage(capturedImage.assets[0].uri);
        }
      } else {
        Alert.alert('Permission Required', 'Camera permission is required to take a photo.');
      }
    } catch (error) {
      Alert.alert('Camera Error', error?.message || String(error));
    }
  }

  async getImageFromGallery() {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status === 'granted') {
        const pickedImage = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [4, 3],
          quality: 1
        });
        if (!pickedImage.canceled && pickedImage.assets && pickedImage.assets.length > 0) {
          await this.processImage(pickedImage.assets[0].uri);
        }
      } else {
        Alert.alert('Permission Required', 'Photo library permission is required to select an image.');
      }
    } catch (error) {
      Alert.alert('Gallery Error', error?.message || String(error));
    }
  }

  async processImage(imageUri) {
    let context;
    let renderedImage;
    try {
      context = ImageManipulator.manipulate(imageUri);
      context.resize({ width: 400 });
      renderedImage = await context.renderAsync();
      const processedImage = await renderedImage.saveAsync({
        format: SaveFormat.PNG
      });
      this.setState({ imageUrl: processedImage.uri });
    } catch (error) {
      Alert.alert('Image Processing Error', error?.message || String(error));
    } finally {
      context?.release?.();
      renderedImage?.release?.();
    }
  }

  handleRegister() {
    Alert.alert('Register', 'Coming soon!');
  }
}

export default Register;

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    margin: 20
  },
  imageContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    margin: 20
  },
  image: {
    margin: 10,
    width: 80,
    height: 60
  },
  buttonWrapper: {
    justifyContent: 'center',
    marginLeft: 10
  },
  formButton: {
    marginTop: 20
  }
});