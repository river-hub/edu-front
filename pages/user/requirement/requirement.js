import { baseUrl } from '../../../utils/api';
const QQMapWX = require('../../../libs/qqmap-wx-jssdk.js')
Page({
    data: {
      productList: [], // 商品列表数据
      page: 1, // 当前页数
      pageSize: 10, // 每页数据量
      hasMore: true, // 是否还有更多数据
      isLoading: false, // 是否正在加载
      isRefreshing: false, // 是否正在刷新
      searchKeyword: "", // 搜索关键词
      address:"",
      types:[],
      type:0,
      action:0
    },
  
   onLoad: function () {

      const that=this
      const qqmapsdk = new QQMapWX({
        key: 'IPYBZ-HI76Z-KJUXP-T24SE-RK2E5-NIF67'
    })
    this.getCurrentLocation();



wx.request({
  url: baseUrl+'/baseOperations/medMaterial/getType',
  success:function(res){
    let types_change=[{id:0,name:'全部',image:"typeImage/全部.png"}].concat(...res.data.data);
    let image;
    for(let i=0;i<types_change.length;i++){
      image=baseUrl+"/"+types_change[i].image
      types_change[i].image=image
    }
    that.setData({
      types:types_change
    })
  }
})

   
    },

    addressShow(){
      if(this.data.addressShow)
      this.setData({
        addressShow:false
      })
      else
      this.setData({
        addressShow:true
      })
    },
    changeButton:function(e){
      // this.setData.({orderType:});
      console.log(e.currentTarget.dataset.action)
      this.setData({
       action:e.currentTarget.dataset.action
      })
       this.loadData();
     },
    onShow() {
        // 页面加载时再次初始化数据
        // 设置刷新状态
      this.setData({ isRefreshing: true });
      // 重置页面数据
      this.setData({
        productList: [], // 清空商品列表
        page: 1, // 重置为第一页
        hasMore: true, // 重置是否有更多数据
        searchKeyword: "" // 清空搜索关键词
      });
      // 重新加载数据
      this.loadData();
    console.log("刷新")
    },
    getCurrentLocation: function () {
      const that=this
      const qqmapsdk = new QQMapWX({
        key: 'IPYBZ-HI76Z-KJUXP-T24SE-RK2E5-NIF67'
    })

      wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        console.log(res)
        qqmapsdk.reverseGeocoder({
          location: {
            latitude: res.latitude,
            longitude: res.longitude
          },
          success: (data) => {
            console.log("当前地址信息：", data);
            // 存储 详细地址 和当前获取的经纬度
            let address = data.result.address + data.result.formatted_addresses.recommend;
            // console.log(address)
            this.setData({
              addressDetail:data.result.formatted_addresses.recommend,
              address: address,
              getAddress:true,
              latitude: data.result.location.lat,
              longitude: data.result.location.lng,
            })           
            this.loadData();
            
      },

      
    })
  },
      fail: (err) => {
          console.error('获取地理位置信息失败，具体错误：', err);
          wx.showToast({
              title: '获取地理位置信息失败，请检查手机设置',
              icon: 'none',
              duration: 2000
          });
          wx.getSetting({
            success: (res) => {
                if (!res.authSetting['scope.userLocation']) {
                    wx.showModal({
                        title: '提示',
                        content: '需要获取您的地理位置权限才能正常使用该功能，请前往设置开启权限',
                        showCancel: true,
                        cancelText: '取消',
                        cancelColor: '#000',
                        confirmText: '去设置',
                        confirmColor: '#3CC51F',
                        success: (modalRes) => {
                            if (modalRes.confirm) {
                                wx.openSetting({
                                    success: (openSettingRes) => {
                                        if (openSettingRes.authSetting['scope.userLocation']) {
                                            // 权限已开启，再次尝试获取位置
                                            this.getCurrentLocation();
                                        } else {
                                            wx.showToast({
                                                title: '您未授予位置权限，部分功能无法使用',
                                                icon: 'none',
                                                duration: 2000
                                            });
                  
                                        }
                                    }
                                });
                            }else{
                              this.setData({
                                addressDetail:"郑州市",
                                getAddress:false,
                                latitude:34.781925,
                                longitude:113.736396
                              })
                              this.loadData();

                            }
                        },fail:(data)=>{
                          // console.log("data")
                        }
                    });
                }
      }
  });
}
})},
    /**
     * 页面相关事件处理函数--监听用户下拉动作
     */
    onPullDownRefresh: function() {
      console.log("下拉刷新触发");
      // 设置刷新状态
      this.setData({ isRefreshing: true });
      // 重置页面数据
      this.setData({
        productList: [], // 清空商品列表
        page: 1, // 重置为第一页
        hasMore: true, // 重置是否有更多数据
        searchKeyword: "" // 清空搜索关键词
      });
      // 重新加载数据
      this.loadData();
    },
  
    // 加载数据
    loadData: function () {
      if (
        // !this.data.hasMore ||
        this.data.longitude==null||
         this.data.isLoading) return;
      
      
      this.setData({ isLoading: true });
      console.log("开始加载数据");
  
      const { page, pageSize, searchKeyword } = this.data;
      // console.log("当前页数：", page);
        console.log("         ")
     wx.request({
        url: baseUrl+"/medMaterial/list",
        method: "GET",
        data: {
          sellOrCollect:"collect",
          type:this.data.type,
          // pages: page,
          // pageSize: pageSize,
          latitude:this.data.latitude,
          longitude:this.data.longitude,
          keyword: searchKeyword,
          orderType:this.data.action
        },
        success: (res) => {
          if (res.statusCode === 200) {
            console.log("返回的数据为：", res);
            const newData = res.data.data || [];
  
            // 处理数据
            const processedData = newData.map((item, index) => {
              return {
                ...item,
                mediaUrl: baseUrl+`/${item.mediaUrl}`,
                uniqueKey: `${item.id}_${index}`
              };
            });
  
            const hasMore = newData.length >= pageSize;
  
            this.setData({
              productList: page === 1 ? processedData : this.data.productList.concat(processedData),
              hasMore: hasMore,
              page: hasMore ? page + 1 : page,
            });
          } else {
            console.error("请求失败:", res);
            wx.showToast({
              title: '加载失败',
              icon: 'error'
            });
          }
        },
        fail: (err) => {
          console.error("请求失败:", err);
          wx.showToast({
            title: '网络错误',
            icon: 'error'
          });
        },
        complete: () => {
          this.setData({ 
            isLoading: false,
            isRefreshing: false
          });
          // 停止下拉刷新动画
          wx.stopPullDownRefresh();
          console.log("数据加载完成");
        }
      });
    },
    pickerChange(res){
      console.log(res)
      this.setData(
        {
          type:res.currentTarget.dataset.index
        }
      )
      this.loadData();
    },
    // 监听上拉触底事件
    onReachBottom: function () {
      console.log("上拉触底已触发");
      this.loadData();
    },
  
    // 搜索输入框内容变化
    onSearchInput: function (e) {
      this.setData({
        searchKeyword: e.detail.value,
      });
    },
  
    // 搜索按钮点击事件
    onSearch: function () {
      // 重置数据，重新加载
      this.setData({
        productList: [], // 清空商品列表
        page: 1, // 重置为第一页
        hasMore: true, // 重置是否有更多数据
      });
      this.loadData(); // 重新加载数据
    },
  
    // 商品点击事件
    onProductTap: function(e) {
      const id = e.currentTarget.dataset.id;
      wx.navigateTo({
        url: `/pages/user/material-detail/material-detail?id=${id}`
      });
    },
  
    // 加载药材列表
    loadMaterialList: function() {
      wx.showLoading({
        title: '加载中...',
      });
  
      wx.request({
        url: baseUrl+'/medMaterial/list',
        method: 'GET',
        success: (res) => {
          if (res.data.status === 'SUCCESS') {
            this.setData({
              productList: res.data.data || []
            });
          } else {
            wx.showToast({
              title: '加载失败',
              icon: 'error'
            });
          }
        },
        fail: () => {
          wx.showToast({
            title: '网络错误',
            icon: 'error'
          });
        },
        complete: () => {
          wx.hideLoading();
        }
      });
    },
  
    // 分享给好友
    onShareAppMessage: function () {
      return {
        title: '清幽高雅',
        path: '/pages/user/mortal-user/mortal-user',
        imageUrl: '/images/share-default.png'
      }
    },
  
    // 分享到朋友圈
    onShareTimeline: function () {
      return {
        title: '清幽高雅',
        query: '',
        imageUrl: '/images/share-default.png'
      }
    },
  });