import React, { Component, PureComponent } from 'react';
import { View, Text, ImageBackground, FlatList, Modal, Button, StyleSheet, PanResponder, Alert, Dimensions, Image } from 'react-native';
import { Card, Icon, Rating, Input } from 'react-native-elements';
import { ScrollView } from 'react-native-virtualized-view';
import * as Animatable from 'react-native-animatable';
import { Carousel } from 'react-native-reanimated-carousel';

// import { DISHES } from '../shared/dishes';
// import { COMMENTS } from '../shared/comments';
import { baseUrl } from '../shared/baseUrl';

const getImageUrl = (image) => {
  if (!image) return '';
  if (image.startsWith('http://') || image.startsWith('https://')) return image;
  return baseUrl + (image.startsWith('/') ? image : '/' + image);
};

export const recognizeDrag = ({ moveX, moveY, dx, dy }) => {
  if (dx < -200) return 1; // right to left
  return 0;
};

export const recognizeComment = ({ moveX, moveY, dx, dy }) => {
  if (dx > 200) return true; // left to right
  return false;
};

class RenderSlider extends Component {
  constructor(props) {
    super(props);
    this.state = {
      width: Dimensions.get('window').width
    };
  }

  render() {
    if (!this.props.dish) {
      return (<View />);
    }
    const images = [
      getImageUrl(this.props.dish.image),
      baseUrl + '/images/buffet.png',
      baseUrl + '/images/logo.png'
    ];
    return (
      <Card onLayout={this.onLayout}>
        <Carousel
          data={images}
          style={{ width: this.state.width - 30, height: 200 }}
          autoplay={true}
          autoplayInterval={1000}
          loop={true}
          renderItem={({ item }) => this.renderImageItem(item)}
        />
      </Card>
    );
  }

  onLayout = (evt) => {
    this.setState({ width: evt.nativeEvent.layout.width });
  };

  renderImageItem(item) {
    return (
      <Image source={{ uri: item }} style={{ width: '100%', height: '100%' }} resizeMode='stretch' />
    );
  }
}

class RenderDish extends Component {
  recognizeDrag = recognizeDrag;
  recognizeComment = recognizeComment;

  render() {
    const dish = this.props.dish;

    // gesture
    const recognizeDrag = this.recognizeDrag;
    const recognizeComment = this.recognizeComment;

    const panResponder = PanResponder.create({
      onStartShouldSetPanResponder: (e, gestureState) => { return true; },
      onPanResponderEnd: (e, gestureState) => {
        if (recognizeDrag(gestureState) === 1 || recognizeDrag(gestureState) === true) {
          Alert.alert(
            'Add Favorite',
            'Are you sure you wish to add ' + (dish ? dish.name : '') + ' to favorite?',
            [
              { text: 'Cancel', onPress: () => { /* nothing */ } },
              { text: 'OK', onPress: () => { this.props.favorite ? alert('Already favorite') : this.props.onPressFavorite() } },
            ]
          );
        } else if (recognizeComment(gestureState)) {
          if (this.props.onPressComment) {
            this.props.onPressComment();
          }
        }
        return true;
      }
    });

    // render
    if (dish != null) {
      return (
        <Card {...panResponder.panHandlers}>
          {/* <ImageBackground
            source={{ uri: getImageUrl(dish.image) }}
            resizeMode="cover"
            style={{
              width: '100%',
              height: 120,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#7cc'
            }}
          >
            <Card.FeaturedTitle style={{ fontWeight: 'bold', textShadowColor: 'rgba(0, 0, 0, 0.75)', textShadowOffset: { width: -1, height: 1 }, textShadowRadius: 8 }}>
              {dish.name}
            </Card.FeaturedTitle>
          </ImageBackground> */}
          <Card.Title>{dish.name}</Card.Title>
          <Card.Divider style={{ height: 1 }} />

          <Text style={{ margin: 10 }}>
            {dish.description}
          </Text>

          {/* [2.1] Căn giữa 2 icon: Favorite và Pencil */}
          <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
            <Icon
              raised
              reverse
              type="font-awesome"
              color="#f50"
              name={this.props.favorite ? 'heart' : 'heart-o'}
              onPress={() =>
                this.props.favorite
                  ? alert('Already favorite')
                  : this.props.onPressFavorite()
              }
            />
            <Icon
              raised
              reverse
              type="font-awesome"
              color="#f50"
              name="pencil"
              onPress={() => this.props.onPressComment()}
            />
          </View>
        </Card>
      );
    }

    return (<View />);
  }
}

// redux
import { connect } from 'react-redux';
const mapStateToProps = (state) => {
  return {
    dishes: state.dishes,
    comments: state.comments,
    favorites: state.favorites
  }
};
import { postFavorite, postComment } from '../redux/ActionCreators';
const mapDispatchToProps = (dispatch) => ({
  postFavorite: (dishId) => dispatch(postFavorite(dishId)),
  postComment: (dishId, rating, author, comment) =>
    dispatch(postComment(dishId, rating, author, comment))
});

// Sử dụng PureComponent để tránh re-render FlatList khi nhập text
class RenderComments extends PureComponent {
  render() {
    return (
      <Card>
        <Card.Title>Comments</Card.Title>
        <Card.Divider style={{ height: 1 }} />

        <FlatList
          data={this.props.comments}
          renderItem={({ item, index }) =>
            this.renderCommentItem(item, index)
          }
          keyExtractor={(item) => item.id.toString()}
        />
      </Card>
    );
  }

  renderCommentItem(item, index) {
    return (
      <View key={index} style={{ margin: 10 }}>
        <Text style={{ fontSize: 14 }}>
          {item.comment}
        </Text>

        {/* [2.2] Hiển thị rating bằng các ngôi sao căn lề trái */}
        <Rating
          readonly
          startingValue={item.rating}
          imageSize={12}
          showRating={false}
          style={{ alignItems: 'flex-start', paddingVertical: 5 }}
        />

        <Text style={{ fontSize: 12 }}>
          {'-- ' + item.author + ', ' + item.date}
        </Text>
      </View>
    );
  }
}

// Tách CommentModal để quản lý local state riêng cho rating, author, comment
// Nhờ đó khi người dùng gõ chữ, chỉ có Modal re-render mà Dishdetail, ScrollView, và Animatable.View không bị re-render -> Triệt tiêu hoàn toàn hiện tượng nhấp nháy màn hình
class CommentModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      rating: 5,
      author: '',
      comment: ''
    };
  }

  resetForm() {
    this.setState({
      rating: 5,
      author: '',
      comment: ''
    });
  }

  handleCancel = () => {
    this.resetForm();
    this.props.onCancel();
  };

  handleSubmit = () => {
    this.props.onSubmit(this.state.rating, this.state.author, this.state.comment);
    this.resetForm();
  };

  render() {
    return (
      <Modal
        animationType={'slide'}
        transparent={false}
        visible={this.props.visible}
        onRequestClose={this.handleCancel}
      >
        <View style={styles.modal}>
          <Rating
            showRating
            ratingCount={5}
            fractions={0}
            startingValue={this.state.rating}
            imageSize={40}
            onFinishRating={(rating) => this.setState({ rating: rating })}
            style={{ paddingVertical: 10 }}
          />

          <Input
            placeholder="Author"
            leftIcon={{ type: 'font-awesome', name: 'user-o' }}
            onChangeText={(author) => this.setState({ author: author })}
            value={this.state.author}
          />

          <Input
            placeholder="Comment"
            leftIcon={{ type: 'font-awesome', name: 'comment-o' }}
            onChangeText={(comment) => this.setState({ comment: comment })}
            value={this.state.comment}
          />

          <View style={{ margin: 10 }}>
            <Button
              title="SUBMIT"
              color="#7cc"
              onPress={this.handleSubmit}
            />
          </View>

          <View style={{ margin: 10 }}>
            <Button
              title="CANCEL"
              color="#757575"
              onPress={this.handleCancel}
            />
          </View>
        </View>
      </Modal>
    );
  }
}

class Dishdetail extends Component {
  constructor(props) {
    super(props);

    this.state = {
      favorites: [],
      showModal: false,
      rating: 5,
      author: '',
      comment: ''
    };
  }

  toggleModal() {
    this.setState({ showModal: !this.state.showModal });
  }

  resetForm() {
    this.setState({
      showModal: false,
      rating: 5,
      author: '',
      comment: ''
    });
  }

  handleComment(dishId, rating, author, comment) {
    const finalRating = rating !== undefined ? rating : this.state.rating;
    const finalAuthor = author !== undefined ? author : this.state.author;
    const finalComment = comment !== undefined ? comment : this.state.comment;

    // [2.4] Dispatch action thêm comment
    this.props.postComment(
      dishId,
      finalRating,
      finalAuthor,
      finalComment
    );
    this.resetForm();
  }

  render() {
    const dishId = parseInt(
      this.props.route.params.dishId,
      10
    );

    const dish = (this.props.dishes.dishes && this.props.dishes.dishes.find((d) => d.id === dishId)) || this.props.dishes.dishes[dishId];
    const comments = this.props.comments.comments.filter((cmt) => cmt.dishId === dishId);
    const favorite = this.props.favorites.some((el) => el === dishId);

    return (
      <View style={{ flex: 1 }}>
        <ScrollView>
          <Animatable.View animation='flipInY' duration={2000} delay={1000}>
            <RenderSlider dish={dish} />
          </Animatable.View>

          <Animatable.View animation='fadeInDown' duration={2000} delay={1000}>
            <RenderDish
              dish={dish}
              favorite={favorite}
              onPressFavorite={() => this.markFavorite(dishId)}
              onPressComment={() => this.toggleModal()}
            />
          </Animatable.View>

          <Animatable.View animation='fadeInUp' duration={2000} delay={1000}>
            <RenderComments comments={comments} />
          </Animatable.View>
        </ScrollView>

        <CommentModal
          visible={this.state.showModal}
          onCancel={() => this.toggleModal()}
          onSubmit={(rating, author, comment) => this.handleComment(dishId, rating, author, comment)}
        />
      </View>
    );
  }

  markFavorite(dishId) {
    this.props.postFavorite(dishId);
  }
}

export default connect(mapStateToProps, mapDispatchToProps)(Dishdetail);

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'center',
    margin: 20
  }
});
