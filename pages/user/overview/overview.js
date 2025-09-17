Page({
  // 分享给好友
  onShareAppMessage: function () {
    return {
      title: '崤函中药材联盟 - 学会概览',
      path: '/pages/user/overview/overview',
      imageUrl: '/images/share-default.png'
    }
  },

  // 分享到朋友圈
  onShareTimeline: function () {
    return {
      title: '崤函中药材联盟 - 学会概览',
      query: '',
      imageUrl: '/images/share-default.png'
    }
  },
});