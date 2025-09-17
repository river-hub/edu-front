// pages/user/need/need.js
import { baseUrl,checkLocationAuth } from '../../../utils/api'; // 引入baseUrl


Page({

    /**
     * 页面的初始数据
     */
    data: {
        list: [], // 存储需求列表数据
        page: 1, // 当前页码
        loading: false, // 是否正在加载数据
        noMoreData: false, // 是否已加载全部数据
        types:[],
        baseUrl:baseUrl,
        selectedIndex:0,
        selectedType:0,
     
    },

    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {
        this.fetchData(true); // 页面加载时自动请求第一页数据
        this.fetchTypes();
    },
    fetchTypes(){
        let that=this;
        wx.request({
            url: baseUrl+'/baseOperations/medMaterial/getType',
            success:function(res){
              // console.log(
              //   res.data.data
              // )
              // that.setData({
              //   types:res.data.data
              // })
              console.log(res);
          
              let types_change=[{id:0,name:'全部',image:"typeImage/全部.png"}].concat(...res.data.data);
              let image;
              for(let i=0;i<types_change.length;i++){
                image=baseUrl+"/"+types_change[i].image
                types_change[i].image=image
             }
              that.setData({
                types:types_change
              })
               console.log(that.data.types)
            }
          })
    },
    pickerChange(res){
        const index=res.currentTarget.dataset.index
        const type=this.data.types[index].id
        this.setData(
          {
            selectedIndex:index,
            selectedType:type
          }
        )
      this.fetchData(true);
    },

    /**
     * 获取需求列表数据
     * @param {boolean} isRefresh 是否是下拉刷新操作，用于清空现有列表
     */
    fetchData(isRefresh) {
        if (this.data.loading || this.data.noMoreData && !isRefresh) {
            // 如果正在加载或已加载全部，且不是下拉刷新，则不执行
            return;
        }

        this.setData({
            loading: true // 设置加载状态为true
        });

        if (isRefresh) {
            this.setData({
                page: 1, // 下拉刷新时重置页码为1
                noMoreData: false, // 重置没有更多数据状态
                list: [] // 清空现有列表
            });
            wx.showNavigationBarLoading(); // 显示顶部加载动画
        }

        const currentPage = this.data.page;
        const type=this.data.selectedType;        
        const userInfo = wx.getStorageSync('adminInfo');
        console.log("userInfo:"+userInfo);
        const userId=userInfo?userInfo.id:-1;

        wx.request({
            url: `${baseUrl}/medMaterial/list-collect`,
            method: 'GET',
            data: {
                pages: currentPage,
                type:type,
                userId:userId
                // pageSize: this.data.pageSize // 后端不接收 pageSize，已移除
            },
            success: (res) => {
                console.log('获取需求列表响应:', res);
                if (res.statusCode === 200 && res.data && res.data.status === 'SUCCESS') {
                    let newData = res.data.data; // 获取新的数据列表

                    if (newData && newData.length > 0) {
                        // 处理图片路径，拼接baseUrl
                        newData = newData.map(item => {
                            // 新增：格式化时间
                            item.displayTime = this.formatDisplayTime(item.updateTime);
                            return item;
                        });
                        this.setData({
                            list: this.data.list.concat(newData), // 将新数据追加到现有列表后
                            page: currentPage + 1 // 页码加1
                        });
                    } else {
                        // 如果返回数据为空，表示没有更多数据了
                        this.setData({
                            noMoreData: true
                        });
                        wx.showToast({
                            title: '到底了~',
                            icon: 'none'
                        });
                    }

                } else {
                    // 请求失败或状态不是SUCCESS
                    wx.showToast({
                        title: res.data.message || '获取数据失败',
                        icon: 'none'
                    });
                    console.error('获取需求列表失败:', res);
                    if (isRefresh) {
                        this.setData({
                            noMoreData: true // 刷新失败也标记为没有更多，防止无限加载
                        });
                    }
                }
            },
            fail: (error) => {
                // 网络请求失败
                wx.showToast({
                    title: '网络请求失败',
                    icon: 'none'
                });
                console.error('网络请求失败:', error);
                if (isRefresh) {
                    this.setData({
                        noMoreData: true // 刷新失败也标记为没有更多
                    });
                }
            },
            complete: () => {
                // 请求完成（成功或失败都会执行）
                this.setData({
                    loading: false // 设置加载状态为false
                });
                if (isRefresh) {
                    wx.hideNavigationBarLoading(); // 隐藏顶部加载动画
                    wx.stopPullDownRefresh(); // 停止下拉刷新动画
                }
            }
        });
    },

    /**
     * 时间格式化函数
     * @param {string|number} updateTime 时间字符串或时间戳
     * @returns {string} 格式化后的时间
     */
    formatDisplayTime(updateTime) {
        // 兼容时间戳和字符串
        let date;
        if (typeof updateTime === 'number') {
            date = new Date(updateTime);
        } else if (typeof updateTime === 'string') {
            // 兼容后端返回的各种格式
            date = new Date(updateTime.replace(/-/g, '/'));
        } else {
            return '';
        }
        const now = new Date();
        // 计算当天0点
        const nowZero = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const dateZero = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const diffMs = now - date;
        const diffMinutes = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor((nowZero - dateZero) / 86400000);

        // 获取年月日
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const nowYear = now.getFullYear();

        // 判断是否为当天
        if (diffDays === 0) {
            if (diffMinutes < 60) {
                return `${diffMinutes <= 0 ? 1 : diffMinutes}分钟前`;
            } else {
                return `${diffHours}小时前`;
            }
        } else if (diffDays === 1) {
            return '1天前';
        } else if (diffDays === 2) {
            return '2天前';
        } else if (diffDays === 3) {
            return '3天前';
        } else if (diffDays > 3 && year === nowYear) {
            // 超过三天但在本年
            return `${month}-${day < 10 ? '0' + day : day}`;
        } else {
            // 不在本年
            return `${year}-${month < 10 ? '0' + month : month}-${day < 10 ? '0' + day : day}`;
        }
    },

    /**
     * 图片预览
     */
    onPreviewImage(e) {
      const { src, imageIndex, itemIndex } = e.currentTarget.dataset;
      const currentItemList = this.data.list[itemIndex].images; // 获取当前列表项的所有图片URL
      const fullUrls=currentItemList.map(item=>{
           return baseUrl+'/'+item;
      });
    //  for(let i=0;i<currentItemList.lenght;i++){
    ///      const item=currentItemList[i];
    //      fullUrls[i]=baseUrl+'/'+item;
    //  }
      console.log("src:"+fullUrls);
      wx.previewImage({
        current: src, // 当前显示图片的http链接
        urls: fullUrls // 需要预览的图片http链接列表
      });
    },

    /**
     * 生命周期函数--监听页面初次渲染完成
     */
    onReady() {

    },

    /**
     * 生命周期函数--监听页面显示
     */
    onShow() {
      this.fetchData(true); 
    },

    /**
     * 生命周期函数--监听页面隐藏
     */
    onHide() {

    },

    /**
     * 生命周期函数--监听页面卸载
     */
    onUnload() {

    },

    /**
     * 页面相关事件处理函数--监听用户下拉动作
     */
    onPullDownRefresh() {
        this.fetchData(true); // 下拉刷新时调用fetchData并传入true
    },

    /**
     * 页面上拉触底事件的处理函数
     */
    onReachBottom() {
        this.fetchData(false); // 上拉触底时调用fetchData加载下一页
    },

    trackDetail(e){
        const itemIndex = e.currentTarget.dataset.itemIndex;
        const item=this.data.list[itemIndex];
        wx.navigateTo({
            url: `/pages/user/need-detail/need-detail?id=${item.id}`,
          });
    },
    
    /**
     * 点赞按钮点击事件
     */
    onLikeTap(e) {
        const itemIndex = e.currentTarget.dataset.itemIndex;
        const item = this.data.list[itemIndex];
        const list=this.data.list;
        const that=this;
        if (!item) return;
        const userInfo = wx.getStorageSync('adminInfo');
        if (!userInfo) {
            wx.showToast({ title: '请先登录', icon: 'none' });
            return;
        }
        wx.request({
            url: `${baseUrl}/comments/like/toggle`,
            method: 'GET',
           
            data: {
                commodityId:item.id,
                userId: userInfo.id
            },
            success: (res) => {
                // 假设后端返回 { liked: true/false, likeCount: 数量 }
                if (res.statusCode === 200 ) {
                    const liked=list[itemIndex].currentUserLike;
                    const likeCount=list[itemIndex].likeCount;
                    list[itemIndex].currentUserLike=!liked;
                    console.log("user:"+list[itemIndex].currentUserLike);
                    list[itemIndex].likeCount=liked?likeCount-1:likeCount+1;
                    that.setData({ list });
                } else {
                    wx.showToast({ title: '操作失败', icon: 'none' });
                }
            },
            fail: () => {
                wx.showToast({ title: '网络错误', icon: 'none' });
            }
        });
    },
        // 分享给好友
        onShareAppMessage: function () {
            return {
                title: '清幽高雅',
                imageUrl: ''
            }
        },
    
        // 分享到朋友圈
        onShareTimeline: function () {
            return {
                title: '清幽高雅',
                imageUrl: ''
            }
        },
})