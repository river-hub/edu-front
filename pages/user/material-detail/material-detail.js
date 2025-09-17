import { baseUrl } from '../../../utils/api';
Page({
  data: {
    baseUrl:baseUrl,
    materialInfo: {},
    imageList: [],
    videoUrl: null,
    showVideoModal: false,
    isFullScreen: false,
    isAdmin:false
  },

  onLoad: function(options) {
    console.log("options为：",options)
    const app = getApp();
    this.setData({
      isAdmin:app.globalData.isAdmin
    })
    // 处理小程序码传参
    if (options.scene) {
      try {
        const scene = decodeURIComponent(options.scene);
        // 直接解析 id=xxx 格式的字符串
        const id = scene.split('=')[1];
        if (id) {
          this.loadMaterialInfo(id);
          this.loadMediaInfo(id);
          return;
        }
      } catch (error) {
        console.error('解析小程序码参数失败:', error);
      }
    }
    
    // 处理普通URL传参
    const id = options.id;
    if (id) {
      console.log("id:",id)
      this.loadMaterialInfo(id);
      this.loadMediaInfo(id);
    } else {
      wx.showToast({
        title: '参数错误',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  // 加载药材基本信息
  loadMaterialInfo: function(id) {
    wx.request({
      url: baseUrl+`/medMaterial/${id}`,
      method: 'GET',
      success: (res) => {
        console.log(res)
        if (res.statusCode === 200 && res.data.status === 'SUCCESS') {
          if(res.data.data==null){
            wx.showToast({
                title: '该物品已删除',
                icon: 'none'
              });
              setTimeout(function() {
                wx.navigateBack();
              }, 1500);
          }else{
            console.log(res.data.data)
          this.setData({
            materialInfo: res.data.data
          });
        }
        }
      },
      fail: (err) => {
        console.error('请求失败:', err);
        wx.showToast({
          title: '网络错误',
          icon: 'none'
        });
      }
    });
  },

  // 加载药材媒体信息
  loadMediaInfo: function(id) {
    wx.request({
      url: baseUrl+`/medMaterial/mediaUrl/${id}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data.status === 'SUCCESS') {
          // 分离图片和视频
          const mediaList = res.data.data;
          const imageList = mediaList.filter(item => item.mediaType === 'image');
          const videoItem = mediaList.find(item => item.mediaType === 'video');
          
          this.setData({
            imageList: imageList,
            videoUrl: videoItem ? baseUrl+`/${videoItem.mediaUrl}` : null
          });
        } else {
          wx.showToast({
            title: '获取媒体失败',
            icon: 'none'
          });
        }
      },
      fail: (err) => {
        console.error('请求失败:', err);
        wx.showToast({
          title: '网络错误',
          icon: 'none'
        });
      }
    });
  },
 startConversation: function() {
    // 检查登录状态
    const userInfo = wx.getStorageSync('adminInfo');
    if (!userInfo) {
      // 显示登录提示对话框
      wx.showModal({
        title: '提示',
        content: '此功能需要登录后才能使用',
        confirmText: '去登录',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            // 用户点击"去登录"按钮
            wx.switchTab({
              url: '/pages/user/profile/profile'
            });
          }
        }
      });
      return;
    }

    // 已登录，继续原有逻辑
    console.log("start conversation");
    const buyerId = userInfo.id;
    console.log("buyerId:" + buyerId);
    const sellerId = this.data.materialInfo.userId;
    console.log("sellerId:" + sellerId);
    const productId = this.data.materialInfo.id;
    
    wx.request({
      url: baseUrl+`/messages/conversation?buyerId=${buyerId}&&sellerId=${sellerId}&&productId=${productId}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200) {
          console.log("res:" + res.data.id);
          const conversationId = res.data.id;
          wx.navigateTo({
            url: `/pages/admin/conversation/conversation?conversationId=${conversationId}&&productId=${productId}`,
          });
        }
      },
      fail: (error) => {
        console.error('创建会话失败：', error);
        wx.showToast({
          title: '创建会话失败',
          icon: 'none'
        });
      }
    });
  },
  // 显示视频弹窗
  showVideo: function() {
    this.setData({
      showVideoModal: true
    });
    // 获取视频上下文
    this.videoContext = wx.createVideoContext('myVideo');
  },

  // 隐藏视频弹窗
  hideVideo: function() {
    if (!this.data.isFullScreen) {
      this.setData({
        showVideoModal: false
      });
      if (this.videoContext) {
        this.videoContext.stop();
      }
    }
  },

  // 阻止视频容器的点击事件冒泡
  catchTapVideo: function() {
    // 仅用于阻止事件冒泡，不需要做任何事情
    return;
  },

  // 处理全屏状态变化
  onFullScreenChange: function(e) {
    this.setData({
      isFullScreen: e.detail.fullScreen
    });
    // 如果退出全屏，检查是否需要关闭弹窗
    if (!e.detail.fullScreen && !this.data.showVideoModal) {
      this.hideVideo();
    }
  },

  // 添加分享功能
  onShareAppMessage: function () {
    const info = this.data.materialInfo;
    const images = this.data.imageList;
    return {
      title: info.name ? `清幽高雅 - ${info.name}` : '清幽高雅',
      path: `/pages/user/material-detail/material-detail?id=${info.id}`,
      imageUrl: images.length > 0 ? `${baseUrl}/${images[0].mediaUrl}` : ''
    }
  },

  // 分享到朋友圈
  onShareTimeline: function () {
    const info = this.data.materialInfo;
    const images = this.data.imageList;
    return {
      title: info.name ? `清幽高雅- ${info.name}` : '清幽高雅',
      query: `id=${info.id}`,
      imageUrl: images.length > 0 ? `${baseUrl}/${images[0].mediaUrl}` : ''
    }
  },
}); 