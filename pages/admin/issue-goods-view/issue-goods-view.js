// pages/admin/issue-goods-view/issue-goods-view.js
import { baseUrl } from '../../../utils/api';

Page({

    /**
     * 页面的初始数据
     */
    data: {
        baseUrl: baseUrl,
        goodsList: [],
        adminInfo: null
    },

    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {
        // 获取本地存储的管理员信息
        const adminInfo = wx.getStorageSync('adminInfo');
        if (adminInfo) {
            this.setData({ adminInfo });
            this.loadGoodsList();
        } else {
            wx.showToast({
                title: '请先登录',
                icon: 'none',
                duration: 2000
            });
            setTimeout(() => {
                wx.navigateBack();
            }, 2000);
        }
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
        if (this.data.adminInfo) {
            this.loadGoodsList();
        }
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
        this.loadGoodsList();
        wx.stopPullDownRefresh();
    },

    /**
     * 页面上拉触底事件的处理函数
     */
    onReachBottom() {

    },

    /**
     * 用户点击右上角分享
     */
    onShareAppMessage() {

    },

    // 加载商品列表
    loadGoodsList() {
        if (!this.data.adminInfo) {
            return;
        }
        
        const adminId = this.data.adminInfo.id;
        wx.showLoading({
            title: '加载中...',
            mask: true
        });

        wx.request({
            url: baseUrl + `/base/mmListByBaseInfoId/${adminId}`,
            method: 'GET',
            data: {
                type: 'sell'
            },
            success: (res) => {
                wx.hideLoading();
                console.log("获取的信息列表为：",res)
                if (res.data.status === 'SUCCESS') {
                    const processedList = (res.data.data || []).map(item => {
                        let fullMediaUrl = '';
                        if (item.mediaUrls) {
                            const separator = this.data.baseUrl.endsWith('/') || item.mediaUrls.startsWith('/') ? '' : '/';
                            fullMediaUrl = this.data.baseUrl + separator + item.mediaUrls;
                        } else {
                            fullMediaUrl = '/images/default-goods.png';
                        }
                        return {
                            ...item,
                            id: item.medMaterialId || item.id,
                            mediaUrls: fullMediaUrl
                        };
                    });
                    this.setData({
                        goodsList: processedList
                    });
                } else {
                    wx.showToast({
                        title: '获取数据失败',
                        icon: 'none',
                        duration: 2000
                    });
                }
            },
            fail: (error) => {
                wx.hideLoading();
                console.error('获取商品列表失败：', error);
                wx.showToast({
                    title: '网络请求失败',
                    icon: 'none',
                    duration: 2000
                });
            }
        });
    },

    // 跳转到商品详情
    goToDetail(e) {
        const id = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/admin/medical-detail/medical-detail?id=${id}&from=goods`
        });
    }
})