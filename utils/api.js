// const baseUrl = 'http://47.92.162.164:8081';
//const baseUrl = 'http://localhost:8081';
const baseUrl = 'https://ads.smxbml.cloud'
//const QQMapWX = require('../libs/qqmap-wx-jssdk.js')
export {
  baseUrl
};
export function checkLocationAuth(result) {
  console.log("cccc")
  wx.getSetting({
    success: (res) => {
      if (res.authSetting['scope.userLocation']) {
        console.log("bbbb")
        getLocation(result);
      } else {
        console.log("ddd")
        wx.authorize({
          scope: 'scope.userLocation',
          success: () => getLocation(result),
          fail: () => {
            console.log('用户拒绝授权');
            result.result="fail"
          }
        });
      }
    }
  });
}
function getLocation(result) {
  console.log("aaa")
  wx.getLocation({
    type: 'gcj02',
    success: (res) => {
      const qqmapsdk = new QQMapWX({  key: 'IPYBZ-HI76Z-KJUXP-T24SE-RK2E5-NIF67'});
      qqmapsdk.reverseGeocoder({
        location: {
          latitude: res.latitude,
          longitude: res.longitude
        },
        success: (res) => {
          result.result="success";
          result.addressDetail=res.result.address_component.province+res.result.address_component.city;
          result.latitude=res.result.location.lat;
          result.longitude=res.result.location.lng
          console.log(JSON.stringify(result))
        }
      });
    }
  });
}