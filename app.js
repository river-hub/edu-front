App({
  globalData: {
      isAdmin: false,
      adminInfo: null,
      produceId:null,
      shareInfo: {
          title: '清幽高雅',
          path: '/pages/user/mortal-user/mortal-user',
          imageUrl: '/images/share-default.png' // 你需要添加一个默认的分享图片
      }
  },
  
  onLaunch: function() {
      // 检查本地存储中是否有登录信息
      const isAdmin = wx.getStorageSync('isAdmin');
      const adminInfo = wx.getStorageSync('adminInfo');


      
      if (isAdmin && adminInfo) {
          // 如果有登录信息，恢复登录状态
          this.globalData.isAdmin = true;
          this.globalData.adminInfo = adminInfo;
          console.log('应用启动，恢复登录状态');
      }

      // // 为所有页面添加分享功能
      // wx.onAppRoute(() => {
      //     const pages = getCurrentPages();
      //     const currentPage = pages[pages.length - 1];
          
      //     if (currentPage) {
      //         // 分享给朋友
      //         if (!currentPage.onShareAppMessage) {
      //             currentPage.onShareAppMessage = () => {
      //                 return this.globalData.shareInfo;
      //             }
      //         }
              
      //         // 分享到朋友圈
      //         if (!currentPage.onShareTimeline) {
      //             currentPage.onShareTimeline = () => {
      //                 return {
      //                     title: this.globalData.shareInfo.title,
      //                     query: '',
      //                     imageUrl: this.globalData.shareInfo.imageUrl
      //                 };
      //             }
      //         }
      //     }
      // });
  }
})
